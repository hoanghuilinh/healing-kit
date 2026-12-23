"use client";

import type { ComponentProps } from "react";
import { Marble } from "shaders/react";

import { ShaderStage, type ShaderStageProps } from "@/components/ui/shader-stage";

/** What is there before the shader is. */
const poster = "data:image/webp;base64,UklGRioBAABXRUJQVlA4IB4BAACwBQCdASoYABIAPpFCnEolo6KhqAgAsBIJZQCxB1/E2B7VxB/5OVSTbSzT4AbrzzY2tTadIAAA/t27G2SFiY9oOUB+5dJCn0x/tOnOyP7Ac4gil6fwOWBsqc6Wix3ewfOwPjp0d9SbVdTpji4OzqrnacNJUFzBcf7RSZ5fL8htdd9+K2aEKgx42L59SfQp4srlTXz/YpPoqm/1pdDNNso4Z2eY1JUA176QjKXyHoWxdKwpfXDYU2YP+aIXtTKBisZK0PPbFdDCZXvN59DVwBUK5CMO2CkwGqytWnyKph9sQBl+tt7rmJPZooPLyZ3vRnIFHYVg/wVGH+HGfEcVrkcVrp3YfCPzZ+LnV/fePb63SiZmaZmep61Xk6W1yAAA";

type Look = Omit<ComponentProps<typeof Marble>, "ref" | "children">;

export interface MarbleShaderProps extends Look, Pick<ShaderStageProps, "ref" | "className" | "children" | "paused"> {}

/** Dark green stone with pale veins, the kind old banks are made of. The veins shift if you watch long enough. */
export function MarbleShader({ ref, className, children, paused, ...look }: MarbleShaderProps) {
  return (
    <ShaderStage
      ref={ref}
      className={className}
      paused={paused}
      poster={poster}
      layers={
        <Marble colorA="#103c34" colorB="#0a2a25" colorC="#e8d9b0" scale={2} turbulence={16} speed={0.02} {...look} />
      }
    >
      {children}
    </ShaderStage>
  );
}

// For React.lazy and next/dynamic, which load the shader engine after the page.
export default MarbleShader;
