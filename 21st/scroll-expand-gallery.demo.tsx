"use client"

import ScrollExpandGallery, { type ScrollExpandGalleryProps, type ScrollExpandSlide } from "./scroll-expand-gallery"

const IMG = "https://framerusercontent.com/images/"

const slides: ScrollExpandSlide[] = [
    { title: "In Motion", image: IMG + "kgphIFUcKJfOR7Q1JyHdvc6a0Ws.png", alt: "Man in white walking barefoot with motion blur on a blue background" },
    { title: "Color Waves", video: "https://framerusercontent.com/assets/8E2kou6PIz8UMqoILBKcR1E4xks.mp4", alt: "Slowly moving waves of orange, pink and teal" },
    { title: "City Rush", image: IMG + "ziG9v1Bdn9OMqWNCE8KgYqTyo.png", alt: "Car speeding down a sunlit city street with motion blur" },
    { title: "Still Water", titleColor: "#FFFFFF", image: IMG + "4eEegpJVerCyJvoU9S3QeKHCV4.png", alt: "Black and white reeds swaying in a calm lake" },
]

const settings: ScrollExpandGalleryProps = {
    mode: "scroll",
    startSize: 0,
    cardRadius: 12,
    zoom: 0,
    scrollPerSlide: 90,
    hold: 15,
    smoothing: 50,
    darken: 22,
    padding: 12,
    radius: 14,
    titleSize: 112,
    titleColor: "#F4F2EE",
    background: "#0B0B0C",
}

export default function Demo(props: Partial<ScrollExpandGalleryProps>) {
    return (
        <div className="w-full bg-[#0B0B0C] text-white">
            <section className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 text-center">
                <p className="text-sm text-white/50">Scroll down</p>
                <h1 className="text-5xl font-semibold tracking-tight sm:text-7xl">Scroll Expand Gallery</h1>
                <p className="max-w-xl text-lg text-white/60">
                    Each photo or video grows from a small card in the middle to full screen, covering the one before it.
                </p>
            </section>
            <ScrollExpandGallery {...settings} slides={slides} {...props} />
            <section className="flex min-h-[60vh] items-center justify-center px-6 text-center">
                <p className="text-2xl text-white/60">The page scrolls on as normal after the last slide.</p>
            </section>
        </div>
    )
}
