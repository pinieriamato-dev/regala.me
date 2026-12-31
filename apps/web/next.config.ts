import type { NextConfig } from 'next'

const config: NextConfig = {
  transpilePackages: ['shared'],
  // The occasion pages had English addresses.
  redirects: async () => Object.entries({
    birthday: 'cumpleanos', baby_shower: 'baby-shower', wedding: 'casamiento', quinceanera: 'quince', graduation: 'graduacion',
  }).map(([from, to]) => ({ source: `/regalos-para/${from}`, destination: `/regalos-para/${to}`, permanent: true })),
  // Don't turn on experimental.viewTransition: with it React lost taps made while the list was saving (7 of 60).
}

export default config
