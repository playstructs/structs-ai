// The Lab's player messages use SDK Coins for every nested field. Keep both
// coin amounts and 64-bit integers as strings all the way to the webapp codec.
const coin = (spec) => spec.message === "/cosmos.base.v1beta1.Coin";
export function fieldHint(spec) {
  if (coin(spec)) return spec.repeated ? "22ualpha, 3uguild.0-2" : "22ualpha";
  return spec.repeated ? "Comma-separated values" : spec.type;
}

export function fieldText(spec, value) {
  const text = (v) => coin(spec) && v && typeof v === "object" ? v.amount + v.denom : String(v ?? "");
  return Array.isArray(value) ? value.map(text).join(", ") : text(value);
}

export function fieldValue(spec, text) {
  function scalar(v) {
    if (coin(spec)) {
      const m = /^(0|[1-9]\d*)([a-zA-Z][\w/:.-]{2,127})$/.exec(v);
      if (!m) throw new Error("Enter each coin as an integer in base units followed by its denomination, such as 22ualpha.");
      return { amount: m[1], denom: m[2] };
    }
    if (spec.type === "bool") {
      if (!/^(true|false)$/.test(v)) throw new Error("Enter true or false.");
      return v === "true";
    }
    return ["enum", "int32", "uint32"].includes(spec.type) ? Number(v) : v;
  }
  return spec.repeated ? text.split(/[\s,]+/).filter(Boolean).map(scalar) : scalar(text);
}

export function ambitChoices(typeUrl, ambits) {
  return typeUrl === "/structs.structs.MsgFleetDepotBuy" ? { none: 0, ...ambits } : ambits;
}
