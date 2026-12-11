import { ChessPageSkeleton } from "@/app/components/shared/feedback/PageSkeletons";

import { chessFont } from "./chessFont";

export default function Loading() {
  return (
    <div className={"appContent " + chessFont.className}>
      <ChessPageSkeleton />
    </div>
  );
}
