import { permanentRedirect } from "next/navigation";

export default function RetiredFunctionalAreasPage() {
  permanentRedirect("/app/settings/job-families");
}
