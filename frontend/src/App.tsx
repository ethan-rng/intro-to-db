import { Layout } from "./Layout";
import { navigate, signedInOrganizer, useRoute } from "./router";
import { Judges } from "./pages/Judges";
import { JudgeView } from "./pages/JudgeView";
import { CompetitorView } from "./pages/CompetitorView";
import { Organizers } from "./pages/Organizers";
import { Overview } from "./pages/Overview";
import { Presentations } from "./pages/Presentations";
import { Reports } from "./pages/Reports";
import { Database, DatabasePublic, type DbTab } from "./pages/Database";
import { SignIn } from "./pages/SignIn";
import { Sponsors } from "./pages/Sponsors";
import { SponsorView } from "./pages/SponsorView";
import { Teams } from "./pages/Teams";

export default function App() {
  const { page, id, sub } = useRoute();
  const dbTab: DbTab = sub === "schema" || sub === "seed" ? sub : "erd";
  const setDbTab = (t: DbTab) => navigate("database", t === "erd" ? null : t);

  // The root (#/) is the sign-in page; anyone who isn't signed in as the right role lands there.
  if (page === "signin") return <SignIn />;
  // The database page is public: inside the console for organizers, standalone for everyone else.
  if (page === "database" && !signedInOrganizer()) return <DatabasePublic tab={dbTab} onTab={setDbTab} />;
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
      {page === "database" && <Database tab={dbTab} onTab={setDbTab} />}
      {page === "judge-view" && <JudgeView id={id!} />}
      {page === "sponsor-view" && <SponsorView id={id!} />}
      {page === "competitor-view" && <CompetitorView id={id!} />}
    </Layout>
  );
}
