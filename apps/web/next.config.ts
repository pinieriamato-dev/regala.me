import type { NextConfig } from 'next'

const config: NextConfig = {
  transpilePackages: ['shared'],
  // Don't turn on experimental.viewTransition: with it React lost taps made while the list was saving (7 of 60).
}

export default config
