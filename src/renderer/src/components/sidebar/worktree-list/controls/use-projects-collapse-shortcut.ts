import { createContext, useCallback, useContext, useLayoutEffect, useRef } from 'react'
import { currentWindowProjectScope } from '@/lib/workspace/ownership/window-ownership-client'
import { useAppStore } from '@/store/index'
import { appStoreActions } from '@/store/actions'
import { selectRailPageHidesWorkspaceList } from '@/components/app-rail/app-rail-layout'
import { hasVisibleOverlay } from '@/lib/overlay-interaction/visible-overlay'
import {
  areAllProjectsCollapsed,
  getRenderedProjectCollapseKeys,
  setAllProjectsCollapsed
} from '../listing/project-collapse-all'
import { cancelPendingProjectsReveal } from '../navigation/pending-reveal-inputs'
import { computeUnmountedSidebarRows } from '../listing/visible-worktrees'
import { useSidebarCollapseShortcut } from '../../use-sidebar-collapse-shortcut'

type Toggle = () => void
type RegisterToggle = (toggle: Toggle | null) => () => void

export const ProjectsShortcutContext = createContext<RegisterToggle | null>(null)

export function useProjectsCollapseShortcut(enabled: boolean, onToggle: Toggle): void {
  const register = useContext(ProjectsShortcutContext)
  useLayoutEffect(() => register?.(enabled ? onToggle : null), [register, enabled, onToggle])
}

function resolveProjectsToggle(mounted: Toggle | null | undefined): Toggle | null {
  const state = useAppStore.getState()
  if (
    mounted === null ||
    state.activeModal !== 'none' ||
    selectRailPageHidesWorkspaceList(state) ||
    hasVisibleOverlay({ ignoreMatches: '[data-contextual-tour-panel="projects-collapse-all"]' }) ||
    document.querySelector('[data-shortcut-recorder-active]')
  ) {
    return null
  }
  if (mounted) {
    return mounted
  }
  if (state.groupBy !== 'repo' || currentWindowProjectScope()) {
    return null
  }
  // The list may mount with a different host filter, or never mount at all.
  const keys = getRenderedProjectCollapseKeys(computeUnmountedSidebarRows())
  if (!keys.length) {
    return null
  }
  const collapse = !areAllProjectsCollapsed(keys, state.collapsedGroups)
  return () => {
    void appStoreActions.recordFeatureInteraction('projects-collapse-all')
    if (collapse) {
      cancelPendingProjectsReveal()
    }
    const current = useAppStore.getState().collapsedGroups
    appStoreActions.setCollapsedGroups(setAllProjectsCollapsed(current, keys, collapse))
  }
}

export function useProjectsShortcutGate(enabled: boolean): RegisterToggle {
  // Undefined until the list mounts, null when the mounted list has no eligible headers.
  const shortcut = useRef<Toggle | null | undefined>(undefined)
  const resolveToggle = useCallback(() => resolveProjectsToggle(shortcut.current), [])
  useSidebarCollapseShortcut('sidebar.projects.toggleCollapse', enabled, resolveToggle)
  useLayoutEffect(() => {
    if (!enabled) {
      return
    }
    const unsubscribeGuestShortcut = window.api.ui.onToggleProjectsCollapse?.(() =>
      resolveToggle()?.()
    )
    return () => {
      unsubscribeGuestShortcut?.()
    }
  }, [enabled, resolveToggle])
  return useCallback((toggle: Toggle | null) => {
    shortcut.current = toggle
    return () => {
      shortcut.current = undefined
    }
  }, [])
}
