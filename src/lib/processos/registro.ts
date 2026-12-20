export const OFICIOS_REGISTRO_DF = Array.from({ length: 9 }, (_, i) => String(i + 1));
export const LIMITE_PROTOCOLO_ACESSO = 100;

export function dadosRegistro(formData: FormData) {
  const numero = formData.get("numero_registro");
  const registro = { numero_registro: typeof numero === "string" ? numero.trim() || null : null };
  if (!formData.has("cartorio_registro")) return registro; // Compatibilidade com formulários já abertos.
  const cartorio = formData.get("cartorio_registro");
  if (typeof cartorio !== "string" || (cartorio !== "" && !OFICIOS_REGISTRO_DF.includes(cartorio))) return null;
  const acesso = formData.get("protocolo_acesso_registro");
  if (cartorio === "2" && acesso !== null && typeof acesso !== "string") return null;
  const protocolo = cartorio === "2" && typeof acesso === "string" ? acesso.trim() : "";
  if (protocolo.length > LIMITE_PROTOCOLO_ACESSO || Array.from(protocolo).some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127)) return null;
  const dados = { ...registro, cartorio_registro: cartorio || null };
  if (cartorio !== "2") return { ...dados, protocolo_acesso_registro: null };
  return protocolo ? { ...dados, protocolo_acesso_registro: protocolo } : dados;
}
