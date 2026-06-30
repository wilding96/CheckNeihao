import { ref } from "vue";
import {
  type ReleaseCombo,
  themes,
  cats,
  msgs,
  footNotes,
} from "@/data/release-themes";

function pick<T>(arr: T[], exclude?: number): { idx: number; item: T } {
  let idx: number;
  do {
    idx = Math.floor(Math.random() * arr.length);
  } while (idx === exclude && arr.length > 1);
  return { idx, item: arr[idx] };
}

export function useRelease() {
  const combo = ref<ReleaseCombo | null>(null);

  function randomize(): ReleaseCombo {
    const old = combo.value;
    const t = pick(themes, old ? themes.indexOf(old.theme) : undefined);
    const c = pick(cats, old ? cats.indexOf(old.cat) : undefined);
    const m = pick(msgs, old ? msgs.indexOf(old.msg) : undefined);
    const f = pick(footNotes, old ? footNotes.indexOf(old.foot) : undefined);

    const result: ReleaseCombo = {
      theme: t.item,
      cat: c.item,
      msg: m.item,
      foot: f.item,
    };
    combo.value = result;
    return result;
  }

  return { combo, randomize };
}
