import type { Metadata } from "next";
import ChessPage from "@/app/components/chess/ChessPage";

import { chessFont } from "./chessFont";

export const metadata: Metadata = {
  title: "Chess",
};

export default function Home() {
  return (
    <div className={"appContent " + chessFont.className}>
      <ChessPage />
    </div>
  );
}
