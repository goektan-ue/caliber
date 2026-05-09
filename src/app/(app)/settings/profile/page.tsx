import { getCurrentMembership } from "@/lib/data/membership";
import { ProfileForms } from "./profile-form";

export default async function ProfilePage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;

  return (
    <ProfileForms
      memberId={membership.memberId}
      email={membership.user.email}
      displayName={membership.displayName}
    />
  );
}
