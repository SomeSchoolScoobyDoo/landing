"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireOrganizationRole } from "@/lib/auth/authorization";
const UUID_PATTERN=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const REQUEST_TYPES=["individual","school","corporation"] as const;
const ENGAGEMENT_TYPES=["private_lessons","cohort_training","workshop","seminar"] as const;
const DELIVERY_MODES=["in_person","live_virtual","hybrid"] as const;
const FOLLOW_UP_CHANNELS=["email","phone","whatsapp"] as const;
const REQUEST_STATUSES=["submitted","under_review","needs_information","proposal_sent","negotiating","accepted","declined","completed"] as const;
function value(data:FormData,key:string,max:number){return String(data.get(key)??"").trim().slice(0,max)}
function oneOf<T extends readonly string[]>(candidate:string,allowed:T):candidate is T[number]{return (allowed as readonly string[]).includes(candidate)}
export async function submitTrainingRequestAction(data:FormData){
 if(value(data,"website",200)) redirect("/training/requested");
 const contactName=value(data,"contactName",120),contactEmail=value(data,"contactEmail",254).toLowerCase(),contactPhone=value(data,"contactPhone",40),subject=value(data,"subject",180),objectives=value(data,"objectives",4000),organizationId=value(data,"organizationId",36),requestedType=value(data,"requestType",20),engagementType=value(data,"engagementType",40),deliveryMode=value(data,"deliveryMode",30),followUpChannel=value(data,"followUpChannel",20),participantCount=Number(value(data,"participantCount",8)),durationDays=Number(value(data,"durationDays",3));
 if(contactName.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)||contactPhone.length<5||subject.length<2||objectives.length<10||!Number.isInteger(participantCount)||participantCount<1||participantCount>10000||!Number.isInteger(durationDays)||durationDays<1||durationDays>30||!oneOf(engagementType,ENGAGEMENT_TYPES)||!oneOf(deliveryMode,DELIVERY_MODES)||!oneOf(followUpChannel,FOLLOW_UP_CHANNELS)) throw new Error("Please review the required fields and submit the training request again.");
 const supabase=await createClient(); let organizationName=value(data,"organizationName",180); let requestType:(typeof REQUEST_TYPES)[number];
 if(organizationId){if(!UUID_PATTERN.test(organizationId))throw new Error("Invalid organization.");await requireOrganizationRole(organizationId,["school_admin","corporate_admin"]);const {data:organization,error}=await supabase.from("organizations").select("id,name,organization_type").eq("id",organizationId).maybeSingle();if(error||!organization)throw new Error("The organization could not be verified.");organizationName=organization.name;requestType=organization.organization_type as (typeof REQUEST_TYPES)[number];}
 else{if(!oneOf(requestedType,REQUEST_TYPES))throw new Error("Please select who is requesting the training.");requestType=requestedType;if(requestType!=="individual"&&organizationName.length<2)throw new Error("Please provide the school or organisation name.");}
 const locationCountry=value(data,"locationCountry",100),locationState=value(data,"locationState",100),locationCity=value(data,"locationCity",100);
 if(deliveryMode!=="live_virtual"&&(!locationCountry||!locationState||!locationCity))throw new Error("Please provide the country, state and city for physical or hybrid training.");
 const {data:result,error}=await supabase.functions.invoke("training-requests",{body:{action:"submit",organizationId:organizationId||null,requestType,organizationName,contactName,contactEmail,contactPhone,engagementType,deliveryMode,subject,audienceLevel:value(data,"audienceLevel",120),participantCount,durationDays,objectives,preferredDates:value(data,"preferredDates",500),locationCountry,locationState,locationCity,venueAddress:value(data,"venueAddress",500),accommodationNeeded:data.get("accommodationNeeded")==="yes",mealsNeeded:data.get("mealsNeeded")==="yes",logisticsNotes:value(data,"logisticsNotes",2000),budgetRange:value(data,"budgetRange",120),followUpChannel}});
 if(error||!result?.ok)throw new Error(result?.error||"Your request could not be saved. Please try again in a moment.");
 if(organizationId)revalidatePath(`/organizations/${organizationId}/admin/training-requests`);redirect("/training/requested");
}
export async function updateOrganizationTrainingRequestAction(data:FormData){
 const organizationId=value(data,"organizationId",36),requestId=value(data,"requestId",36),status=value(data,"status",40),internalNotes=value(data,"internalNotes",4000);
 if(!UUID_PATTERN.test(organizationId)||!UUID_PATTERN.test(requestId)||!oneOf(status,REQUEST_STATUSES))throw new Error("Invalid training request update.");
 await requireOrganizationRole(organizationId,["school_admin","corporate_admin"]);const supabase=await createClient();const {data:result,error}=await supabase.functions.invoke("training-requests",{body:{action:"update_organization",organizationId,requestId,status,internalNotes}});
 if(error||!result?.ok)throw new Error(result?.error||"The request could not be updated. Check your access and try again.");revalidatePath(`/organizations/${organizationId}/admin/training-requests`);
}
export async function updatePlatformTrainingRequestAction(data:FormData){
 const requestId=value(data,"requestId",36),status=value(data,"status",40),internalNotes=value(data,"internalNotes",4000);
 if(!UUID_PATTERN.test(requestId)||!oneOf(status,REQUEST_STATUSES))throw new Error("Invalid training request update.");
 const supabase=await createClient();const {data:result,error}=await supabase.functions.invoke("training-requests",{body:{action:"update_platform",requestId,status,internalNotes}});
 if(error||!result?.ok)throw new Error(result?.error||"The request could not be updated. Check platform administrator access.");revalidatePath("/admin/training-requests");
}
