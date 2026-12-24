import { toDay } from "../../shared/domain/dates";
import { isVideoUrl } from "../../shared/domain/video";
import { getJson, HttpError } from "../../shared/infrastructure/http";
import type { RecordStatus, Submission } from "../domain/records";

const URL = "https://api.aredl.net/v2/api/aredl/submissions/@me";
const KEY = "submissions";

interface ApiPage {
  pages: number;
  data: { level: { id: string }; status: string; reviewer_notes?: string | null; video_url: string; created_at: string }[];
}

interface Saved {
  userId: string;
  submissions: Submission[];
}

const STATUS: Record<string, RecordStatus> = {
  Accepted: "approved", Denied: "denied", Pending: "pending", UnderConsideration: "considered",
  Claimed: "review", UnderReview: "review", CopyReview: "review",
};

/** null: la AREDL no aceptó la clave. La clave va directo a la AREDL y no se guarda. */
export async function fetchSubmissions(userId: string, apiKey: string): Promise<Submission[] | null> {
  const submissions: Submission[] = [];
  try {
    for (let page = 1, pages = 1; page <= pages; page++) {
      // Del más viejo al más nuevo: si un nivel se envió dos veces, queda el último estado.
      const result = await getJson<ApiPage>(`${URL}?sort=OldestUpdatedAt&per_page=100&page=${page}`, {
        headers: { authorization: `Bearer ${apiKey}` },
      });
      pages = result.pages;
      submissions.push(...result.data.map(s => ({
        level: s.level.id, status: STATUS[s.status] ?? "review", note: s.reviewer_notes || null,
        video: isVideoUrl(s.video_url) ? s.video_url : null,
        date: toDay(new Date(s.created_at)),
      })));
    }
  } catch (err) {
    if (err instanceof HttpError && (err.status === 401 || err.status === 403)) return null;
    throw err;
  }
  localStorage.setItem(KEY, JSON.stringify({ userId, submissions } satisfies Saved));
  return submissions;
}

/** Los de la última consulta en este navegador, o null si ese usuario no hizo ninguna. */
export function savedSubmissions(userId: string): Submission[] | null {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
  return saved?.userId === userId ? saved.submissions : null;
}

export const forgetSubmissions = () => localStorage.removeItem(KEY);
