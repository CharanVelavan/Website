import AwardList from "@/components/AwardList";

export default function AchievementsPage() {
  return (
    <main className="mx-auto max-w-[1264px] px-5 pt-8 pb-20 md:px-8 md:pt-14">
      <h1 className="mb-10">Achievements <span className="text-(--acc)">&amp; awards</span></h1>
      <AwardList />
    </main>
  );
}
