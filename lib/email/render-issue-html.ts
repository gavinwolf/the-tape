import { render } from "@react-email/render";
import { TapeIssue } from "@/components/email/TapeIssue";
import type { IssueData } from "@/lib/email/load-issue";

export async function renderIssueHtml(data: IssueData): Promise<string> {
  return render(TapeIssue({ data }));
}
