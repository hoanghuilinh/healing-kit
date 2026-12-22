import { TiltCard, TiltLayer, type TiltCardProps } from "@/components/ui/tilt-card";

export default function TiltCardDemo(props: Partial<TiltCardProps>) {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <TiltCard className="w-72 rounded-3xl md:w-80" {...props}>
        <TiltLayer depth={1} className="bg-linear-to-b from-[#f6b27a] via-[#f7d3a6] to-[#fbe9cf]" />
        <TiltLayer depth={0.85}>
          <div className="absolute top-[22%] left-[54%] size-28 -translate-x-1/2 rounded-full bg-[#e4502e] md:size-32" />
        </TiltLayer>
        <TiltLayer depth={0.65}>
          <Ridge fill="#dba08d" d="M0 214 C22 200 34 190 52 176 C62 168 70 170 80 178 C98 192 104 190 120 172 C134 156 146 146 160 150 C176 156 186 178 204 184 C222 190 232 176 250 170 C270 164 286 178 300 186 V400 H0Z" />
        </TiltLayer>
        <TiltLayer depth={0.42}>
          <Ridge fill="#a8737c" d="M0 246 C30 222 48 214 70 226 C92 238 104 252 126 240 C150 226 164 204 188 206 C212 208 222 236 244 240 C268 244 284 230 300 222 V400 H0Z" />
        </TiltLayer>
        <TiltLayer depth={0.24}>
          <Ridge fill="#5d4a63" d="M0 262 C26 270 44 284 72 278 C104 270 122 246 154 250 C186 254 200 284 232 284 C262 284 280 266 300 262 V400 H0Z" />
        </TiltLayer>
        <TiltLayer depth={0.08}>
          <Ridge fill="#33324c" d="M0 306 C34 288 66 288 98 300 C136 314 166 312 200 296 C236 280 270 286 300 300 V400 H0Z" />
          <Ridge fill="#232540" d="M0 348 C40 330 84 336 124 344 C176 354 232 336 300 344 V400 H0Z" />
        </TiltLayer>
        <TiltLayer depth={-0.25} className="flex flex-col justify-between p-6">
          <p className="text-sm font-medium text-[#4a2417]">Night train SP3</p>
          <div className="text-[#fdf1e0]">
            <h2 className="text-4xl font-semibold tracking-tight">Sa Pa</h2>
            <p className="mt-1 text-sm">Leaves Hà Nội 22:00, wakes up above the clouds.</p>
          </div>
        </TiltLayer>
      </TiltCard>
    </div>
  );
}

function Ridge({ d, fill }: { d: string; fill: string }) {
  return (
    <svg aria-hidden viewBox="0 0 300 400" preserveAspectRatio="none" className="absolute inset-0 size-full">
      <path d={d} fill={fill} />
    </svg>
  );
}
