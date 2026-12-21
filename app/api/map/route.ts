import { snapshot } from "../../../lib/github";
import { analyze } from "../../../lib/graph";
export async function GET(req: Request) {
  return snapshot(req, analyze);
}
