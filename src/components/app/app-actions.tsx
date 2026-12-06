"use client";

import { useAppUI } from "@/components/app/app-ui";
import { DownloadIcon, useInstall } from "@/components/app/install";
import { ChevronRight, HelpIcon, SparkIcon } from "@/components/app/icons";

/** Account-page rows that open Help or replay the tour. */
export function HelpAndTourRows() {
  const ui = useAppUI();
  return (
    <>
      <ActionRow icon={<HelpIcon />} label="Help and FAQs" onClick={ui.openHelp} />
      <ActionRow icon={<SparkIcon />} label="Take the quick tour" onClick={ui.startTour} />
    </>
  );
}

/** "Install the app" row; hidden when already installed. */
export function InstallRow() {
  const install = useInstall();
  if (!install.available) return null;
  return (
    <ul className="overflow-hidden rounded-2xl border border-line bg-white">
      <ActionRow icon={<DownloadIcon />} label="Install the InEdX app" onClick={install.open} />
    </ul>
  );
}

function ActionRow({ icon, label, onClick }: { icon: React.ReactElement; label: string; onClick: () => void }) {
  return (
    <li className="border-b border-line last:border-0">
      <button type="button" onClick={onClick} className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left hover:bg-canvas active:bg-line/60">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-canvas text-ink-2 [&>svg]:size-5">{icon}</span>
        <span className="min-w-0 flex-1 text-[15px] font-medium text-ink">{label}</span>
        <ChevronRight className="size-4 shrink-0 text-subtle" />
      </button>
    </li>
  );
}
