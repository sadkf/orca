import React, { useCallback } from 'react'
import { selectRailPageHidesWorkspaceList } from '@/components/app-rail/app-rail-layout'
import { useSidebarCollapseShortcut } from '@/components/sidebar/use-sidebar-collapse-shortcut'
import { SectionCollapseAllButton } from '@/components/sidebar/worktree-list/controls/SectionCollapseAllButton'
import { useTranslate } from '@/i18n/use-translate'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { hasVisibleOverlay } from '@/lib/overlay-interaction/visible-overlay'
import { useAppStore } from '@/store/index'
import type { BotCollapseAll } from './use-bot-collapse-all'

const TOGGLE_ATTRIBUTES = { 'data-bots-collapse-toggle': '' } as const

export function BotsCollapseAllButton({
  collapseAll
}: {
  collapseAll: BotCollapseAll
}): React.JSX.Element {
  const t = useTranslate()
  const shortcut = useOptionalShortcutLabel('sidebar.bots.toggleAllRows')
  const resolveToggle = useCallback(() => {
    const state = useAppStore.getState()
    if (
      state.activeModal !== 'none' ||
      selectRailPageHidesWorkspaceList(state) ||
      hasVisibleOverlay() ||
      document.querySelector('[data-shortcut-recorder-active]')
    ) {
      return null
    }
    return collapseAll.toggle
  }, [collapseAll.toggle])
  useSidebarCollapseShortcut('sidebar.bots.toggleAllRows', Boolean(shortcut), resolveToggle)
  return (
    // Above the header's fold button, so it takes its own clicks.
    <span className="relative flex">
      <SectionCollapseAllButton
        allCollapsed={collapseAll.allCollapsed}
        onToggle={collapseAll.toggle}
        collapseLabel={t('bots.section.collapseAll', 'Collapse all bots')}
        expandLabel={t('bots.section.expandAll', 'Expand all bots')}
        toggleAttributes={TOGGLE_ATTRIBUTES}
      />
    </span>
  )
}
