import { CameraIcon } from "@healing-icons/react";

import { layerKinds } from "@/lib/layer-kinds";

import type { MixLayer } from "./preview-stage";

const isCamera = ({ id }: MixLayer) => Boolean(layerKinds[id].camera);
export const usesCamera = (layers: MixLayer[]): boolean => layers.some((layer) => isCamera(layer) || usesCamera(layer.kids));
/** The mix as it is before anybody has said yes to the camera. */
export const withoutCamera = (layers: MixLayer[]): MixLayer[] => layers.filter((layer) => !isCamera(layer)).map((layer) => ({ ...layer, kids: withoutCamera(layer.kids) }));

/** A link must not turn on somebody's camera. One press does. */
export const AskCamera = ({ onYes }: { onYes: () => void }) => (
  <div className="absolute inset-0 z-10 grid place-content-center justify-items-center gap-3 bg-black/60 p-6 text-center text-label text-white">
    <button type="button" onClick={onYes} className="flex h-11 items-center gap-2 rounded-full bg-white px-5 text-body font-medium text-black hover:bg-white/90">
      <CameraIcon size={18} />
      Turn on the camera
    </button>
    <p className="max-w-64">This mix has a layer for it. The picture never leaves your browser.</p>
  </div>
);
