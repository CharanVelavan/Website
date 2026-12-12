import LabBar from "@/components/LabBar";

export const metadata = {
  title: "Achievements",
  description: "Competition results and awards earned by Charan Velavan in engineering and public speaking.",
  alternates: { canonical: "/achievements" },
};

export default function AchievementsLayout({ children }) {
  return <><LabBar />{children}</>;
}
