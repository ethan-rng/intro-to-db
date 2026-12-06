import { Layout } from "./Layout";
import { signedInOrganizer, useRoute } from "./router";
import { Judges } from "./pages/Judges";
import { JudgeView } from "./pages/JudgeView";
import { CompetitorView } from "./pages/CompetitorView";
import { Organizers } from "./pages/Organizers";
import { Overview } from "./pages/Overview";
import { Presentations } from "./pages/Presentations";
import { Reports } from "./pages/Reports";
import { SignIn } from "./pages/SignIn";
import { Sponsors } from "./pages/Sponsors";
import { SponsorView } from "./pages/SponsorView";
import { Teams } from "./pages/Teams";

export default function App() {
  const { page, id } = useRoute();

  // The root (#/) is the sign-in page; anyone who isn't signed in as the right role lands there.
  if (page === "signin") return <SignIn />;
  if (page === "judge-view" && !id) return <SignIn initialRole="judge" />;
  if (page === "sponsor-view" && !id) return <SignIn initialRole="sponsor" />;
  if (page === "competitor-view" && !id) return <SignIn initialRole="competitor" />;
  const organizerPage = !page.endsWith("-view");
  if (organizerPage && !signedInOrganizer()) return <SignIn initialRole="organizer" />;

  return (
    <Layout page={page} id={id}>
      {page === "overview" && <Overview />}
      {page === "presentations" && <Presentations id={id} />}
      {page === "teams" && <Teams id={id} />}
      {page === "judges" && <Judges id={id} />}
      {page === "sponsors" && <Sponsors />}
      {page === "organizers" && <Organizers />}
      {page === "reports" && <Reports />}
      {page === "judge-view" && <JudgeView id={id!} />}
      {page === "sponsor-view" && <SponsorView id={id!} />}
      {page === "competitor-view" && <CompetitorView id={id!} />}
    </Layout>
  );
}
