import { redirect } from "next/navigation";

/** Módulo desativado operacionalmente: os registros e arquivos são preservados. */
export default function ModuloInativoLayout() {
  redirect("/");
}
