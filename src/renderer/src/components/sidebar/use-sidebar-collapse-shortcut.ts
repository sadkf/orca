import { useLayoutEffect } from 'react'
import { useAppStore } from '@/store/index'
import { createKeyboardDoubleTapReader } from '@/hooks/app-commands/keyboard-double-tap-reader'
import { getKeybindingContext } from '@/lib/app-commands/app-command-handlers'
import { addAppKeyListener, removeAppKeyListener } from '@/lib/keyboard/app-keyboard-router'
import { textFieldClaimsActionKey } from '@/lib/keyboard/text-field-shortcut-policy'
import { getShortcutPlatform } from '@/lib/keyboard/shortcut-platform'
import { showTerminalShortcutCaptureNotification } from '@/lib/notifications/terminal-shortcut-capture-notification'
import { keybindingMatchesAction } from '../../../../shared/keybindings/matching'

export function useSidebarCollapseShortcut(
  actionId: 'sidebar.projects.toggleCollapse' | 'sidebar.bots.toggleAllRows',
  enabled: boolean,
  resolveToggle: () => (() => void) | null
): void {
  useLayoutEffect(() => {
    if (!enabled) {
      return
    }
    const { readKeyDown, readKeyUp, reset } = createKeyboardDoubleTapReader()
    const onKeyDown = (event: KeyboardEvent): void => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.key === 'Process' ||
        event.getModifierState('AltGraph')
      ) {
        return
      }
      const detected = readKeyDown(event)
      const input = detected ? { doubleTapModifier: detected.modifier } : event
      const { keybindings, settings } = useAppStore.getState()
      const platform = getShortcutPlatform()
      const context = getKeybindingContext(event.target)
      const terminalShortcutPolicy = settings?.terminalShortcutPolicy
      if (
        !keybindingMatchesAction(actionId, input, platform, keybindings, {
          context,
          terminalShortcutPolicy
        }) ||
        textFieldClaimsActionKey(event, actionId)
      ) {
        return
      }
      const toggle = resolveToggle()
      if (!toggle) {
        return
      }
      event.preventDefault()
      event.stopPropagation()
      if (context === 'terminal' && (terminalShortcutPolicy ?? 'orca-first') === 'orca-first') {
        showTerminalShortcutCaptureNotification({ actionId, platform, keybindings })
      }
      toggle()
    }
    addAppKeyListener('keydown', onKeyDown)
    addAppKeyListener('keyup', readKeyUp)
    window.addEventListener('blur', reset)
    return () => {
      removeAppKeyListener('keydown', onKeyDown)
      removeAppKeyListener('keyup', readKeyUp)
      window.removeEventListener('blur', reset)
    }
  }, [actionId, enabled, resolveToggle])
}
