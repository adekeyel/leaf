// Recruiter ↔ candidate messaging helpers.
import { supabase } from "@/integrations/supabase/client";

export type Conversation = {
  id: string;
  employer_id: string;
  candidate_id: string;
  job_id: string | null;
  subject: string | null;
  last_message_at: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
};

export async function fetchConversations(): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from("conversations")
    .select("id,employer_id,candidate_id,job_id,subject,last_message_at")
    .order("last_message_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Conversation[];
}

export async function fetchMessages(conversationId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from("messages")
    .select("id,conversation_id,sender_id,body,read_at,created_at")
    .eq("conversation_id", conversationId)
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as Message[];
}

export async function sendMessage(conversationId: string, senderId: string, body: string) {
  const { error } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender_id: senderId,
    body,
  });
  if (error) throw new Error(error.message);
  await supabase
    .from("conversations")
    .update({ last_message_at: new Date().toISOString() })
    .eq("id", conversationId);
}

/** Finds or creates the conversation between an employer and a candidate. */
export async function ensureConversation(input: {
  employerId: string;
  candidateId: string;
  jobId?: string | null;
  subject?: string;
}): Promise<string> {
  const query = supabase
    .from("conversations")
    .select("id")
    .eq("employer_id", input.employerId)
    .eq("candidate_id", input.candidateId);
  const { data: existing } = input.jobId
    ? await query.eq("job_id", input.jobId).maybeSingle()
    : await query.is("job_id", null).maybeSingle();
  if (existing?.id) return existing.id;

  const { data, error } = await supabase
    .from("conversations")
    .insert({
      employer_id: input.employerId,
      candidate_id: input.candidateId,
      job_id: input.jobId ?? null,
      subject: input.subject ?? null,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id;
}

/** Names for every participant across the given conversations. */
export async function fetchParticipantNames(ids: string[]): Promise<Record<string, string>> {
  if (ids.length === 0) return {};
  const { data } = await (supabase as any).rpc("contact_cards", { _ids: ids });
  const map: Record<string, string> = {};
  for (const p of (data ?? []) as Array<Record<string, string>>) {
    map[p.id] = p.company_name || p.full_name || p.email || "LEAF user";
  }
  return map;
}
