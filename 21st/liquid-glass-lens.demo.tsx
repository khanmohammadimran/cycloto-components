"use client"

import LiquidGlassLens, { type LiquidGlassLensProps } from "./liquid-glass-lens"

const settings = {
    size: 160,
    density: 100,
    edgeWidth: 40,
    magnify: 125,
    rainbow: 100,
    frost: 0,
    shine: 100,
    smoothing: 35,
    stretch: 100,
    centerDot: false,
    hideCursor: false,
}

const photos = [
    { src: "https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=600&q=80&auto=format&fit=crop", alt: "Pink and teal paint swirl" },
    { src: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&q=80&auto=format&fit=crop", alt: "Soft colourful gradient waves" },
    { src: "https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?w=600&q=80&auto=format&fit=crop", alt: "Blue abstract light shapes" },
]

export default function Demo(props: Partial<LiquidGlassLensProps>) {
    const lens = { ...settings, ...props }
    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center gap-10 bg-background px-6 py-16 text-foreground">
            <LiquidGlassLens {...lens} />
            <p className="text-sm text-muted-foreground">Move your mouse over the page</p>
            <h1 className="text-center text-5xl font-semibold tracking-tight sm:text-7xl md:text-8xl">Look through the glass</h1>
            <p className="max-w-xl text-center text-lg text-muted-foreground">
                A liquid glass cursor that magnifies the middle and bends everything around its rim, with soft rainbow edges.
            </p>
            <div className="grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
                {photos.map((p) => (
                    <img key={p.src} src={p.src} alt={p.alt} className="aspect-[4/5] w-full rounded-2xl object-cover" />
                ))}
            </div>
            <button
                type="button"
                id="liquid-glass-demo-button"
                className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
                Clicks still work
            </button>
        </div>
    )
}
