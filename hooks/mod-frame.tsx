import type { Elements, RenderSurface } from 'claude-code'

type SurfaceElements = Elements[RenderSurface]

const LOCKUP_HEIGHT = 64
const LOCKUP_WIDTH = 218
const LOADER_SIZE = 48

export const LOADER_DONE_HOLD_MS = 1500

export function ModHeader(ui: SurfaceElements, lockup: string | null | undefined, title: string, detail?: unknown) {
  const { Box, Text } = ui

  return (
    <Box flexDirection="column" gap={1}>
      {'Svg' in ui && lockup ? (
        <Box flexDirection="row" justifyContent="center">
          <ui.Svg source={lockup} alt="Integrated Strategies" width={LOCKUP_WIDTH} height={LOCKUP_HEIGHT} isInteractive />
        </Box>
      ) : null}
      <Box flexDirection="column">
        <Text bold>{title}</Text>
        {detail ?? null}
      </Box>
    </Box>
  )
}

export function ModLoader(ui: SurfaceElements, loader: string | null | undefined, text: string, isDone = false) {
  const { Box, Text } = ui

  return (
    <Box flexDirection="column" alignItems="center" justifyContent="center" gap={1} paddingY={2}>
      {'Svg' in ui && loader ? (
        <ui.Svg source={loader} alt={isDone ? 'Done' : 'Loading'} width={LOADER_SIZE} height={LOADER_SIZE} isInteractive />
      ) : null}
      <Text dimColor>{text}</Text>
    </Box>
  )
}
