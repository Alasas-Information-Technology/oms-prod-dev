import { permanentRedirect } from "next/navigation";

export default function RetiredJobDescriptionsPage() {
  permanentRedirect("/app/settings/job-families");
}
