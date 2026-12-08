import SessionAccess from "@/components/SessionAccess";
import { OrganizerWorkspaceView } from "@/components/organizer/OrganizerWorkspaceView";

export default function OrganizerPage() {
  return (
    <SessionAccess roles={[1, 2, 3]}>
      <OrganizerWorkspaceView />
    </SessionAccess>
  );
}
