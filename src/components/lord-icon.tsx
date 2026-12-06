"use client"

import * as React from "react"

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "lord-icon": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string
          trigger?: string
          delay?: string | number
          state?: string
          colors?: string
          target?: string
          stroke?: string | number
        },
        HTMLElement
      >
    }
  }
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "lord-icon": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string
          trigger?: string
          delay?: string | number
          state?: string
          colors?: string
          target?: string
          stroke?: string | number
        },
        HTMLElement
      >
    }
  }
}

export interface LordIconProps extends React.HTMLAttributes<HTMLElement> {
  src: string
  trigger?: "hover" | "click" | "loop" | "loop-on-hover" | "morph" | "sequence" | "boomerang"
  state?: string
  colors?: string
  delay?: string | number
  stroke?: string | number
  target?: string
  size?: number | string
}

export function LordIcon({
  src = "https://cdn.lordicon.com/swqmjczo.json",
  trigger = "morph",
  state = "morph-select",
  colors = "primary:#ffffff",
  delay,
  stroke,
  target = "a, button, li, label, div, input, form",
  size = 18,
  className,
  style,
  ...props
}: Partial<LordIconProps> & { src?: string }) {
  return (
    <lord-icon
      src={src}
      trigger={trigger}
      state={state}
      colors={colors}
      delay={delay}
      stroke={stroke}
      target={target}
      style={{
        width: typeof size === "number" ? `${size}px` : size,
        height: typeof size === "number" ? `${size}px` : size,
        display: "inline-block",
        verticalAlign: "middle",
        flexShrink: 0,
        ...style,
      }}
      className={className}
      {...props}
    />
  )
}
