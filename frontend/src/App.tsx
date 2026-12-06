import { Layout } from "./Layout";
import { useRoute } from "./router";
import { Judges } from "./pages/Judges";
import { JudgeView } from "./pages/JudgeView";
import { CompetitorView } from "./pages/CompetitorView";
import { Organizers } from "./pages/Organizers";
import { Overview } from "./pages/Overview";
import { Presentations } from "./pages/Presentations";
import { Reports } from "./pages/Reports";
import { Sponsors } from "./pages/Sponsors";
import { SponsorView } from "./pages/SponsorView";
import { Teams } from "./pages/Teams";

export default function App() {
  const { page, id } = useRoute();
  return (
    <Layout page={page} id={id}>
      {page === "overview" && <Overview />}
      {page === "presentations" && <Presentations id={id} />}
      {page === "teams" && <Teams id={id} />}
      {page === "judges" && <Judges id={id} />}
      {page === "sponsors" && <Sponsors />}
      {page === "organizers" && <Organizers />}
      {page === "reports" && <Reports />}
      {page === "judge-view" && <JudgeView id={id} />}
      {page === "sponsor-view" && <SponsorView id={id} />}
      {page === "competitor-view" && <CompetitorView id={id} />}
    </Layout>
  );
}
