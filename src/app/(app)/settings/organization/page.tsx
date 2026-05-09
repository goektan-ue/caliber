import { getCurrentMembership } from "@/lib/data/membership";
import { OrganizationForm } from "./organization-form";

export default async function OrganizationPage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;

  return (
    <OrganizationForm
      orgId={membership.org.id}
      name={membership.org.name}
      description={membership.org.description}
      thesis={membership.org.thesis}
      canEdit={membership.role === "admin"}
    />
  );
}
