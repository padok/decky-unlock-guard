import {
  ButtonItem,
  ConfirmModal,
  showModal,
  definePlugin,
  Field,
  PanelSection,
  PanelSectionRow,
  SliderField,
  ToggleField,
} from "@decky/ui";
import { callable, toaster } from "@decky/api";
import { useEffect, useState } from "react";
import { FaShieldAlt } from "react-icons/fa";

type Status = {
  bios: string;
  gpu_od_max: number | null;
  ppt: { fast?: number; slow?: number } | null;
  slider_tdp_max: number | null;
  slider_gpu_max: number | null;
  slider_fix_installed: boolean;
  slider_fix_active: boolean;
  wanted_tdp_max: number | null;
  wanted_gpu_max: number | null;
  bios_update_unit: string;
  baseline: { bios: string; gpu_od_max: number; ppt: any } | null;
  esp: string | null;
  patcher_source: string[];
  patcher_on_esp: boolean;
  patcher_boot_entry: string | null;
  bios_compatible: boolean;
  bios_update_check: { target: string; sha256: string | null; problem: string | null };
  patcher_check: { ok: boolean; name?: string; reason?: string };
  warnings: string[];
};

const status = callable<[], Status>("status");
const saveBaseline = callable<[], Status>("save_baseline");
const applySliderFix = callable<[number, number], Status>("apply_slider_fix");
const removeSliderFix = callable<[], Status>("remove_slider_fix");
const setBiosAutoupdate = callable<[boolean], Status>("set_bios_autoupdate");
const installPatcher = callable<[], Status>("install_patcher_to_esp");
const removePatcher = callable<[], Status>("remove_patcher_from_esp");
const rebootToPatcher = callable<[], boolean>("reboot_to_patcher");

function Content() {
  const [s, setS] = useState<Status | null>(null);
  const [tdp, setTdp] = useState(22);
  const [gpu, setGpu] = useState(2000);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<Status>, ok?: string) => {
    setBusy(true);
    try {
      setS(await fn());
      if (ok) toaster.toast({ title: "Deck Unlock Guard", body: ok });
    } catch (e) {
      toaster.toast({ title: "Deck Unlock Guard", body: String(e) });
    }
    setBusy(false);
  };

  useEffect(() => {
    status().then((st) => {
      setS(st);
      if (st.wanted_tdp_max) setTdp(st.wanted_tdp_max);
      const od = st.gpu_od_max ?? 1600;
      setGpu(Math.min(st.wanted_gpu_max ?? od, od));
    });
  }, []);

  if (!s) return <PanelSection title="Status">Loading…</PanelSection>;
  const od = s.gpu_od_max ?? 1600;
  const ppt = s.ppt ? ` · PPT fast/slow ${s.ppt.fast ?? "?"} / ${s.ppt.slow ?? "?"} W` : "";

  return (
    <>
      <PanelSection title="Status">
        {s.warnings.length === 0 ? (
          <PanelSectionRow>
            <Field label="All good" description="BIOS unlock and slider limits are in place." />
          </PanelSectionRow>
        ) : (
          s.warnings.map((w) => (
            <PanelSectionRow key={w}>
              <Field label="⚠ Warning" description={w} />
            </PanelSectionRow>
          ))
        )}
        <PanelSectionRow>
          <Field label="BIOS" description={`${s.bios}${s.bios_compatible ? "" : " (not on compatibility list)"} · GPU up to ${od} MHz${ppt}`} />
        </PanelSectionRow>
        <PanelSectionRow>
          <Field
            label="Steam sliders"
            description={`max ${s.slider_tdp_max ?? "?"} W · GPU max ${s.slider_gpu_max ?? "?"} MHz`}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={busy} onClick={() => run(saveBaseline, "Saved as known-good")}>
            Save current BIOS state as known-good
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title="Steam slider limits">
        <PanelSectionRow>
          <SliderField label="TDP max (W)" value={tdp} min={15} max={30} step={1} showValue onChange={setTdp} />
        </PanelSectionRow>
        <PanelSectionRow>
          <SliderField label="GPU max (MHz)" value={gpu} min={1600} max={od} step={50} showValue onChange={setGpu} />
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={busy} onClick={() => run(() => applySliderFix(tdp, gpu), "Slider limits applied")}>
            {s.slider_fix_installed ? "Re-apply slider limits" : "Apply slider limits (survives updates)"}
          </ButtonItem>
        </PanelSectionRow>
        {s.slider_fix_installed && (
          <PanelSectionRow>
            <ButtonItem layout="below" disabled={busy} onClick={() => run(removeSliderFix, "Back to stock sliders")}>
              Remove slider fix
            </ButtonItem>
          </PanelSectionRow>
        )}
      </PanelSection>

      <PanelSection title="BIOS">
        <PanelSectionRow>
          <ToggleField
            label="Automatic BIOS updates"
            description={
              s.bios_update_check.problem
                ? `SteamOS ships BIOS ${s.bios_update_check.target}: ${s.bios_update_check.problem}.`
                : `SteamOS ships BIOS ${s.bios_update_check.target}, verified for the patcher.`
            }
            checked={s.bios_update_unit !== "masked"}
            disabled={busy}
            onChange={(v) => run(() => setBiosAutoupdate(v))}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <Field
            label="Unlock patcher on internal disk"
            description={
              s.patcher_on_esp
                ? "Installed. Reboot into it below, or: power off, hold Vol+ and Power, Boot From File → esp → efi → deck-unlock → the .efi."
                : s.patcher_source.length
                  ? s.patcher_check.ok
                    ? `Verified: ${s.patcher_check.name}`
                    : `Blocked: ${s.patcher_check.reason}`
                  : "Put your patcher files (.efi and config) into ~/bios-unlock to install them."
            }
          />
        </PanelSectionRow>
        {!s.patcher_on_esp && s.patcher_check.ok && (
          <PanelSectionRow>
            <ButtonItem layout="below" disabled={busy} onClick={() => run(installPatcher, "Patcher copied to the EFI partition")}>
              Install patcher to internal disk
            </ButtonItem>
          </PanelSectionRow>
        )}
        {s.patcher_on_esp && s.patcher_boot_entry && (
          <PanelSectionRow>
            <ButtonItem
              layout="below"
              disabled={busy}
              onClick={() =>
                showModal(
                  <ConfirmModal
                    strTitle="Reboot into BIOS unlock?"
                    strDescription="The Deck restarts once into the patcher, which opens the BIOS Setup Utility with the hidden power menus. Save and exit there to boot SteamOS again."
                    strOKButtonText="Reboot"
                    onOK={() => rebootToPatcher()}
                  />,
                )
              }
            >
              Reboot into BIOS unlock
            </ButtonItem>
          </PanelSectionRow>
        )}
        {s.patcher_on_esp && (
          <PanelSectionRow>
            <ButtonItem layout="below" disabled={busy} onClick={() => run(removePatcher, "Patcher removed")}>
              Remove patcher from internal disk
            </ButtonItem>
          </PanelSectionRow>
        )}
      </PanelSection>
    </>
  );
}

export default definePlugin(() => {
  status()
    .then((st) => {
      if (st.warnings.length)
        toaster.toast({ title: "Deck Unlock Guard", body: st.warnings[0] });
    })
    .catch(() => {});
  return {
    name: "Deck Unlock Guard",
    titleView: <div>Deck Unlock Guard</div>,
    content: <Content />,
    icon: <FaShieldAlt />,
  };
});
