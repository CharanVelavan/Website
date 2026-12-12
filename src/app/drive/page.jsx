import Drive from "./Drive";

export const metadata = {
  title: "Drive DeskBot",
  description: "Drive Charan’s simulated DeskBot T1 across hills and ramps with a keyboard or touch controls.",
  alternates: { canonical: "/drive" },
};

export default function DrivePage() {
  return <Drive />;
}
