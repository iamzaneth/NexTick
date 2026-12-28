import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent, ReactNode } from 'react';

import type {
  ChartPaneLayout,
  IndicatorGroup,
  IndicatorPriceSource,
  IndicatorSetting,
  IndicatorValue,
  MacdIndicatorSetting,
  SinglePeriodIndicatorSetting,
} from '../../model/chartTypes';
import Dropdown from '../../../../shared/Dropdown';
import { useExitTransition } from '../../../../shared/useExitTransition';
import { formatLastPrice } from '../../../../shared/market/display';
import { formatChartValue } from '../../../../shared/market/candles';
import { mergeIndicatorSettings } from '../indicatorSettings';
import IndicatorEyeIcon from './IndicatorEyeIcon';
import {
  INDICATOR_GROUPS,
  INDICATOR_SETTINGS_TABS,
  LINE_WIDTH_OPTIONS,
  PRICE_SOURCE_OPTIONS,
  buildSlotSettings,
  clampPeriod,
  cloneSettings,
  getClampedSettingsWindowPosition,
  getDefaultSlotPeriod,
  getLegendPaneIndex,
  getPaneLegendLayout,
  getPaneLegendTop,
  getSettingsTabForGroup,
  isZeroPeriodSetting,
  resolveInitialGroup,
  supportsIndicatorSlots,
} from '../indicatorSettingsModel';
import type { IndicatorSettingsTab } from '../indicatorSettingsModel';

interface IndicatorLegendProps {
  settings: IndicatorSetting[];
  allSettings: IndicatorSetting[];
  allDefaultSettings: IndicatorSetting[];
  values: IndicatorValue[];
  hiddenGroups: IndicatorGroup[];
  paneLayouts: ChartPaneLayout[];
  mainPaneTopOffset: number;
  settingsWindow: { id: number; initialGroup: IndicatorGroup | null } | null;
  onToggleGroupVisibility: (group: IndicatorGroup) => void;
  onDismissGroup: (group: IndicatorGroup) => void;
  onOpenSettingsWindow: (group: IndicatorGroup | null) => void;
  onCloseSettingsWindow: () => void;
  onApplySettings: (settings: IndicatorSetting[]) => void;
}

export default function IndicatorLegend({
  settings,
  allSettings,
  allDefaultSettings,
  values,
  hiddenGroups,
  paneLayouts,
  mainPaneTopOffset,
  settingsWindow,
  onToggleGroupVisibility,
  onDismissGroup,
  onOpenSettingsWindow,
  onCloseSettingsWindow,
  onApplySettings,
}: IndicatorLegendProps) {
  const activeGroups = useMemo(
    () =>
      new Set(
        settings
          .filter((setting) => setting.visible && !hiddenGroups.includes(setting.group))
          .map((setting) => setting.group),
      ),
    [hiddenGroups, settings],
  );
  const groupedSettings = useMemo(
    () =>
      INDICATOR_GROUPS.map(({ group, label }) => ({
        group,
        label,
        paneIndex: getLegendPaneIndex(group, activeGroups),
        settings: settings.filter((setting) => setting.group === group && setting.visible),
      })).filter(({ settings }) => settings.length > 0),
    [activeGroups, settings],
  );
  const paneLegendGroups = useMemo(() => {
    const groupsByPane = new Map<number, typeof groupedSettings>();

    groupedSettings.forEach((groupSettings) => {
      const paneGroups = groupsByPane.get(groupSettings.paneIndex) ?? [];
      groupsByPane.set(groupSettings.paneIndex, [...paneGroups, groupSettings]);
    });

    return Array.from(groupsByPane.entries())
      .map(([paneIndex, groups]) => ({ paneIndex, groups }))
      .sort((a, b) => a.paneIndex - b.paneIndex);
  }, [groupedSettings]);
  const settingsVisibilityKey = allSettings
    .map((setting) => `${setting.id}:${setting.visible ? 1 : 0}`)
    .join('|');
  // Save can change visibility. Keep the same window and drag position during its exit.
  const [closingWindow, setClosingWindow] = useState<{ id: number; visibilityKey: string } | null>(
    null,
  );
  const closing = closingWindow?.id === settingsWindow?.id ? closingWindow : null;
  const requestClose = useCallback(() => {
    if (settingsWindow && !closing) {
      setClosingWindow({ id: settingsWindow.id, visibilityKey: settingsVisibilityKey });
    }
  }, [settingsWindow, settingsVisibilityKey, closing]);
  const dialogRef = useRef<HTMLDivElement>(null);
  useExitTransition(dialogRef, !!closing, () => {
    setClosingWindow(null);
    onCloseSettingsWindow();
  });

  return (
    <>
      {paneLegendGroups.map(({ paneIndex, groups }) => {
        const paneLayout = getPaneLegendLayout(paneLayouts, paneIndex);

        return (
          <PaneIndicatorLegend
            key={paneIndex}
            paneLayout={paneLayout}
            groups={groups}
            values={values}
            hiddenGroups={hiddenGroups}
            top={
              paneIndex === 0 ? paneLayout.top + mainPaneTopOffset : getPaneLegendTop(paneLayout)
            }
            onToggleGroupVisibility={onToggleGroupVisibility}
            onOpenSettingsWindow={onOpenSettingsWindow}
            onDismissGroup={onDismissGroup}
          />
        );
      })}

      {settingsWindow && (
        <IndicatorSettingsWindow
          key={`${settingsWindow.id}-${closing?.visibilityKey ?? settingsVisibilityKey}`}
          dialogRef={dialogRef}
          closing={!!closing}
          initialGroup={settingsWindow.initialGroup}
          settings={allSettings}
          defaultSettings={allDefaultSettings}
          onApply={onApplySettings}
          onClose={requestClose}
        />
      )}
    </>
  );
}

interface PaneIndicatorLegendProps {
  paneLayout: ChartPaneLayout;
  groups: Array<{
    group: IndicatorGroup;
    label: string;
    settings: IndicatorSetting[];
  }>;
  values: IndicatorValue[];
  hiddenGroups: IndicatorGroup[];
  top: number;
  onToggleGroupVisibility: (group: IndicatorGroup) => void;
  onOpenSettingsWindow: (group: IndicatorGroup) => void;
  onDismissGroup: (group: IndicatorGroup) => void;
}

function PaneIndicatorLegend({
  paneLayout,
  groups,
  values,
  hiddenGroups,
  top,
  onToggleGroupVisibility,
  onOpenSettingsWindow,
  onDismissGroup,
}: PaneIndicatorLegendProps) {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <div className="chart-legend z-10" style={{ top }}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="chart-legend-toggle"
        title={isOpen ? 'Hide indicators' : 'Show indicators'}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className={`h-4 w-4 transition-transform duration-300 ease-out ${
            isOpen ? 'rotate-0' : '-rotate-90'
          }`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      <div
        inert={!isOpen}
        className={`min-w-0 overflow-hidden transition-[max-width] duration-200 ease-out ${
          isOpen ? 'max-w-[min(780px,calc(100%-28px))]' : 'max-w-0'
        }`}
      >
        <div
          className="flex w-[min(780px,calc(100cqw-28px))] flex-wrap gap-1 overflow-auto pl-1 text-xs"
          style={{
            maxHeight: Math.max(36, paneLayout.height - (top - paneLayout.top) - 6),
          }}
        >
          {groups.map(({ group, label, settings: groupSettings }) => (
            <IndicatorLegendRow
              key={group}
              group={group}
              label={label}
              settings={groupSettings}
              values={values}
              isHidden={hiddenGroups.includes(group)}
              onToggleVisibility={onToggleGroupVisibility}
              onOpenSettings={onOpenSettingsWindow}
              onDismiss={onDismissGroup}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface IndicatorSettingsWindowProps {
  dialogRef: React.RefObject<HTMLDivElement | null>;
  closing: boolean;
  initialGroup: IndicatorGroup | null;
  settings: IndicatorSetting[];
  defaultSettings: IndicatorSetting[];
  onApply: (settings: IndicatorSetting[]) => void;
  onClose: () => void;
}

type SettingsMotion = 'tab-forward' | 'tab-back' | 'group-forward' | 'group-back';

interface SettingsSelection {
  group: IndicatorGroup | null;
  motion?: SettingsMotion;
  fromHeight?: number;
}

function selectionOffset(index: number) {
  return { '--selection-offset': `${index * 100}%` } as CSSProperties;
}

function IndicatorSettingsWindow({
  dialogRef,
  closing,
  initialGroup,
  settings,
  defaultSettings,
  onApply,
  onClose,
}: IndicatorSettingsWindowProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [{ group: activeGroup, motion, fromHeight }, setSelection] = useState<SettingsSelection>(
    () => ({
      group: initialGroup ?? resolveInitialGroup(settings),
    }),
  );
  const activeSettingsTab = activeGroup ? getSettingsTabForGroup(activeGroup) : 'main';
  const [draftSettings, setDraftSettings] = useState<IndicatorSetting[]>(() =>
    cloneSettings(settings),
  );
  const [windowPosition, setWindowPosition] = useState(() =>
    getClampedSettingsWindowPosition({
      x: (window.innerWidth - 760) / 2,
      y: (window.innerHeight - 560) / 2,
    }),
  );
  const [dragState, setDragState] = useState<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  useEffect(() => {
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [onClose]);

  const activeGroupLabel =
    INDICATOR_GROUPS.find((item) => item.group === activeGroup)?.label ?? 'Indicator';

  const settingsGroups = useMemo(
    () =>
      INDICATOR_GROUPS.map(({ group, label }) => ({
        group,
        label,
        settings: draftSettings.filter((setting) => setting.group === group),
      })).filter(({ settings }) => settings.length > 0),
    [draftSettings],
  );

  const activeTabGroups = useMemo(() => {
    const tab =
      INDICATOR_SETTINGS_TABS.find((item) => item.id === activeSettingsTab) ??
      INDICATOR_SETTINGS_TABS[0];
    return settingsGroups.filter(({ group }) => tab.groups.includes(group));
  }, [activeSettingsTab, settingsGroups]);
  const activeGroupIndex = activeTabGroups.findIndex(({ group }) => group === activeGroup);

  const activeDraftSettings = useMemo(
    () => draftSettings.filter((setting) => setting.group === activeGroup),
    [activeGroup, draftSettings],
  );

  const updateDraftGroupSettings = (
    group: IndicatorGroup,
    nextGroupSettings: IndicatorSetting[],
  ) => {
    setDraftSettings((currentSettings) => {
      return mergeIndicatorSettings(
        currentSettings,
        nextGroupSettings.filter((setting) => setting.group === group),
      );
    });
  };

  const setGroupVisibility = (group: IndicatorGroup, visible: boolean) => {
    setDraftSettings((currentSettings) =>
      currentSettings.map((setting) =>
        setting.group === group
          ? { ...setting, visible: visible && !isZeroPeriodSetting(setting) }
          : setting,
      ),
    );
  };

  useEffect(() => {
    if (!dragState || closing) {
      return;
    }

    const handleMouseMove = (event: MouseEvent) => {
      setWindowPosition(
        getClampedSettingsWindowPosition({
          x: Math.max(8, dragState.originX + event.clientX - dragState.startX),
          y: Math.max(8, dragState.originY + event.clientY - dragState.startY),
        }),
      );
    };

    const handleMouseUp = () => setDragState(null);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragState, closing]);

  useEffect(() => {
    const handleResize = () => {
      setWindowPosition((position) => getClampedSettingsWindowPosition(position));
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const selectGroup = (group: IndicatorGroup, motion: SettingsMotion) => {
    if (group !== activeGroup) {
      setSelection({ group, motion, fromHeight: bodyRef.current?.offsetHeight });
    }
  };

  // Start at the visible height, including when a second click interrupts a resize.
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body || !fromHeight || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const toHeight = body.offsetHeight;
    if (fromHeight === toHeight) {
      return;
    }
    const resize = body.animate(
      { height: [`${fromHeight}px`, `${toHeight}px`] },
      { duration: 190, easing: 'cubic-bezier(0.2, 0.8, 0.25, 1)' },
    );
    return () => resize.cancel();
  }, [activeGroup, fromHeight]);

  const handleSettingsTabChange = (tab: IndicatorSettingsTab) => {
    if (tab === activeSettingsTab) {
      return;
    }
    const firstGroupInTab = settingsGroups.find(
      ({ group }) => getSettingsTabForGroup(group) === tab,
    );

    if (firstGroupInTab) {
      selectGroup(firstGroupInTab.group, tab === 'main' ? 'tab-back' : 'tab-forward');
    }
  };

  const handleApply = () => {
    onApply(draftSettings);
    onClose();
  };

  const handleReset = () => {
    if (!activeGroup) {
      return;
    }

    if (supportsIndicatorSlots(activeGroup)) {
      const currentSlots = buildSlotSettings(
        activeGroup,
        activeGroupLabel,
        draftSettings.filter((setting) => setting.group === activeGroup),
      );
      const defaultSlots = buildSlotSettings(
        activeGroup,
        activeGroupLabel,
        defaultSettings.filter((setting) => setting.group === activeGroup),
      ).map((setting, index) => ({
        ...setting,
        visible: currentSlots[index]?.visible ?? setting.visible,
      }));

      setDraftSettings((currentSettings) => [
        ...currentSettings.filter((setting) => setting.group !== activeGroup),
        ...defaultSlots,
      ]);
      return;
    }

    const currentById = new Map(draftSettings.map((setting) => [setting.id, setting]));
    const defaults = cloneSettings(
      defaultSettings.filter((setting) => setting.group === activeGroup),
    ).map((setting) => {
      const currentSetting = currentById.get(setting.id);
      return currentSetting ? { ...setting, visible: currentSetting.visible } : setting;
    });

    const defaultsById = new Map(defaults.map((setting) => [setting.id, setting]));
    setDraftSettings((currentSettings) =>
      currentSettings.map((setting) => defaultsById.get(setting.id) ?? setting),
    );
  };

  const handleHeaderMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragState({
      startX: event.clientX,
      startY: event.clientY,
      originX: windowPosition.x,
      originY: windowPosition.y,
    });
  };

  if (!activeGroup) {
    return null;
  }

  return (
    <div
      ref={dialogRef}
      inert={closing}
      role="dialog"
      aria-label="Indicator settings"
      className="indicator-settings-window fixed z-50 flex max-h-[min(560px,calc(100dvh-24px))] w-[min(760px,calc(100vw-24px))] flex-col overflow-hidden rounded-lg border border-(--control-line) bg-(--panel) shadow-2xl shadow-black/60"
      style={{ left: windowPosition.x, top: windowPosition.y }}
    >
      <div
        className="flex h-11 shrink-0 cursor-move select-none items-center justify-between border-b border-(--control-line) bg-(--panel) px-3"
        onMouseDown={handleHeaderMouseDown}
      >
        <div
          className="indicator-settings-nav grid grid-cols-2"
          style={selectionOffset(
            INDICATOR_SETTINGS_TABS.findIndex(({ id }) => id === activeSettingsTab),
          )}
        >
          {INDICATOR_SETTINGS_TABS.map((tab) => (
            <button
              key={tab.id}
              aria-label={tab.label}
              aria-pressed={activeSettingsTab === tab.id}
              type="button"
              onClick={() => handleSettingsTabChange(tab.id)}
              className={`h-8 rounded px-2 sm:px-3 text-sm font-semibold transition-colors ${
                activeSettingsTab === tab.id
                  ? 'text-(--accent)'
                  : 'text-(--muted) hover:text-white focus:text-white'
              }`}
            >
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.id === 'main' ? 'Main chart' : 'Sub-panels'}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded border border-transparent text-(--muted) transition hover:border-(--muted) hover:text-white focus:border-(--muted) focus:text-white motion-safe:active:scale-90"
          title="Close settings"
        >
          <CloseIcon />
        </button>
      </div>

      <div
        ref={bodyRef}
        className="indicator-settings-body grid min-h-0 flex-auto grid-rows-[auto_minmax(0,1fr)] md:grid-rows-1 md:grid-cols-[154px_minmax(0,1fr)] bg-(--page)"
        data-motion={motion}
      >
        <div className="min-h-0 overflow-auto border-r border-(--control-line) bg-(--raised) py-1 md:py-3">
          <div className="hidden md:block px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-(--muted)">
            {activeSettingsTab === 'main' ? 'Main chart' : 'Sub panels'}
          </div>
          <div
            key={activeSettingsTab}
            className="indicator-settings-nav indicator-settings-groups mx-0.5 grid grid-flow-col auto-cols-fr md:mx-2 md:grid-flow-row"
            style={selectionOffset(activeGroupIndex)}
          >
            {activeTabGroups.map(({ group, label, settings: groupSettings }, index) => {
              const isVisible = groupSettings.some((setting) => setting.visible);
              const isActive = activeGroup === group;

              return (
                <div
                  key={group}
                  className="flex h-10 min-w-0 items-center gap-1 px-1 md:gap-2 md:px-2"
                >
                  <VisibilityCheckbox
                    checked={isVisible}
                    onChange={(visible) => setGroupVisibility(group, visible)}
                    label={`${isVisible ? 'Hide' : 'Show'} ${label}`}
                  />
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() =>
                      selectGroup(group, index > activeGroupIndex ? 'group-forward' : 'group-back')
                    }
                    className={`flex h-8 min-w-0 flex-1 items-center justify-between gap-2 text-left text-sm font-semibold transition-colors ${
                      isActive ? 'text-white' : 'text-(--secondary) hover:text-white'
                    }`}
                  >
                    <span className="truncate">{label}</span>
                    <span
                      className={`hidden md:inline transition ${isActive ? 'text-(--accent)' : 'opacity-50 motion-safe:-translate-x-1'}`}
                    >
                      <ChevronRightIcon />
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex min-w-0 min-h-0 flex-col overflow-hidden bg-(--panel)">
          <div
            key={activeGroup}
            className="indicator-settings-content min-h-0 flex-1 overflow-auto px-2 py-3 sm:px-4"
          >
            <div className="mb-3 border-b border-(--control-line) pb-2 text-sm font-semibold text-(--secondary)">
              {activeGroupLabel}
            </div>
            <IndicatorSettingsForm
              group={activeGroup}
              groupLabel={activeGroupLabel}
              settings={activeDraftSettings}
              onChange={(nextGroupSettings) => {
                if (activeGroup) {
                  updateDraftGroupSettings(activeGroup, nextGroupSettings);
                }
              }}
            />
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-(--control-line) bg-(--panel) px-4 py-2.5">
            <button
              type="button"
              onClick={handleReset}
              className="h-8 min-w-28 rounded border border-(--control-line) bg-(--raised) px-4 text-sm font-semibold text-(--secondary) transition hover:border-(--muted) hover:text-white motion-safe:active:scale-95"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="h-8 min-w-28 rounded bg-(--accent) px-4 text-sm font-semibold text-(--page) transition hover:brightness-110 motion-safe:active:scale-95"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface IndicatorLegendRowProps {
  group: IndicatorGroup;
  label: string;
  settings: IndicatorSetting[];
  values: IndicatorValue[];
  isHidden: boolean;
  onToggleVisibility: (group: IndicatorGroup) => void;
  onOpenSettings: (group: IndicatorGroup) => void;
  onDismiss: (group: IndicatorGroup) => void;
}

function IndicatorLegendRow({
  group,
  label,
  settings,
  values,
  isHidden,
  onToggleVisibility,
  onOpenSettings,
  onDismiss,
}: IndicatorLegendRowProps) {
  return (
    <div className="chart-legend-box flex-wrap gap-x-2 gap-y-1 py-0.5 pr-1 pl-1.5">
      <div className="contents">
        {isHidden ? (
          <button
            onClick={() => onToggleVisibility(group)}
            className="flex items-center gap-1 text-(--muted)"
            title={'Show ' + label}
          >
            {label} · hidden
          </button>
        ) : group === 'macd' ? (
          <MacdLegendValues settings={settings} values={values} />
        ) : (
          settings.map((setting) => (
            <SingleLegendValue
              key={setting.id}
              setting={setting as SinglePeriodIndicatorSetting}
              values={values}
            />
          ))
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-0.5 border-l border-(--control-line) pl-1">
        <button
          type="button"
          onClick={() => onToggleVisibility(group)}
          className="h-5 w-5 text-(--muted) hover:text-white flex items-center justify-center transition-colors"
          title={isHidden ? `Show ${label}` : `Hide ${label}`}
        >
          <IndicatorEyeIcon isVisible={!isHidden} />
        </button>
        <button
          type="button"
          onClick={() => onOpenSettings(group)}
          className="h-5 w-5 text-(--muted) hover:text-white flex items-center justify-center transition-colors"
          title={`${label} settings`}
        >
          <GearIcon />
        </button>
        <button
          type="button"
          onClick={() => onDismiss(group)}
          className="h-5 w-5 text-(--muted) hover:text-white flex items-center justify-center transition-colors"
          title={`Remove ${label} until reload`}
        >
          <CloseIcon />
        </button>
      </div>
    </div>
  );
}

function SingleLegendValue({
  setting,
  values,
}: {
  setting: SinglePeriodIndicatorSetting;
  values: IndicatorValue[];
}) {
  const indicatorValue = values.find((value) => value.id === setting.id);
  const format =
    setting.group === 'ema' || setting.group === 'ma' ? formatLastPrice : formatChartValue;

  return (
    <span className="whitespace-nowrap text-(--secondary)">
      {setting.label}({setting.period}){' '}
      <span style={{ color: setting.color }}>
        {indicatorValue ? format(indicatorValue.value) : '--'}
      </span>
    </span>
  );
}

function MacdLegendValues({
  settings,
  values,
}: {
  settings: IndicatorSetting[];
  values: IndicatorValue[];
}) {
  const macdSetting = settings[0] as MacdIndicatorSetting | undefined;
  if (!macdSetting) {
    return null;
  }

  const macdValue = values.find((value) => value.id === `${macdSetting.id}-macd`);
  const signalValue = values.find((value) => value.id === `${macdSetting.id}-signal`);

  return (
    <>
      <span className="whitespace-nowrap text-(--secondary)">
        MACD({macdSetting.fastPeriod},{macdSetting.slowPeriod}):{' '}
        <span style={{ color: macdSetting.macdColor }}>
          {macdValue ? formatChartValue(macdValue.value) : '--'}
        </span>
      </span>
      <span className="whitespace-nowrap text-(--secondary)">
        Signal({macdSetting.signalPeriod}):{' '}
        <span style={{ color: macdSetting.signalColor }}>
          {signalValue ? formatChartValue(signalValue.value) : '--'}
        </span>
      </span>
    </>
  );
}

function IndicatorSettingsForm({
  group,
  groupLabel,
  settings,
  onChange,
}: {
  group: IndicatorGroup;
  groupLabel: string;
  settings: IndicatorSetting[];
  onChange: (settings: IndicatorSetting[]) => void;
}) {
  const editableSettings = supportsIndicatorSlots(group)
    ? buildSlotSettings(group, groupLabel, settings)
    : settings;

  if (editableSettings.length === 0) {
    return <div className="text-sm text-(--muted)">No settings available.</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      {editableSettings.map((setting, index) =>
        setting.group === 'macd' ? (
          <MacdSettingsEditor
            key={setting.id}
            setting={setting}
            onChange={(nextSetting) =>
              onChange(
                editableSettings.map((item) => (item.id === nextSetting.id ? nextSetting : item)),
              )
            }
          />
        ) : (
          <SingleSettingsEditor
            key={setting.id}
            setting={setting}
            rowLabel={
              supportsIndicatorSlots(group)
                ? `${groupLabel}${index + 1}`
                : `${setting.label}${setting.period}`
            }
            defaultPeriod={getDefaultSlotPeriod(group, index + 1)}
            onChange={(nextSetting) =>
              onChange(
                editableSettings.map((item) => (item.id === nextSetting.id ? nextSetting : item)),
              )
            }
          />
        ),
      )}
    </div>
  );
}

function SingleSettingsEditor({
  setting,
  rowLabel,
  defaultPeriod,
  onChange,
}: {
  setting: SinglePeriodIndicatorSetting;
  rowLabel: string;
  defaultPeriod: number;
  onChange: (setting: SinglePeriodIndicatorSetting) => void;
}) {
  const isVolumeMa = setting.group === 'volume-ma';

  return (
    <div className="indicator-row grid md:grid-cols-[28px_minmax(54px,0.8fr)_72px_92px_104px_44px] items-center gap-2">
      <VisibilityCheckbox
        checked={setting.visible}
        onChange={(visible) =>
          onChange({
            ...setting,
            visible,
            period: visible && setting.period <= 0 ? Math.max(1, defaultPeriod) : setting.period,
          })
        }
        label={`Show ${rowLabel}`}
      />
      <span className="text-sm font-semibold text-(--secondary)">{rowLabel}</span>
      <NumberInput
        value={setting.period}
        min={1}
        max={250}
        onChange={(period) => onChange({ ...setting, period })}
      />
      <SourceSelect
        value={setting.source}
        isVolumeMa={isVolumeMa}
        onChange={(source) => onChange({ ...setting, source })}
      />
      <LineWidthSelect
        value={setting.lineWidth}
        onChange={(lineWidth) => onChange({ ...setting, lineWidth })}
      />
      <ColorInput value={setting.color} onChange={(color) => onChange({ ...setting, color })} />
    </div>
  );
}

function MacdSettingsEditor({
  setting,
  onChange,
}: {
  setting: MacdIndicatorSetting;
  onChange: (setting: MacdIndicatorSetting) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[32px_1fr] items-center gap-3">
        <VisibilityCheckbox
          checked={setting.visible}
          onChange={(visible) => onChange({ ...setting, visible })}
          label={`Show ${setting.label}`}
        />
        <span className="text-sm font-semibold text-(--secondary)">{setting.label}</span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Fast">
          <NumberInput
            value={setting.fastPeriod}
            min={1}
            max={99}
            onChange={(fastPeriod) => onChange({ ...setting, fastPeriod })}
          />
        </Field>
        <Field label="Slow">
          <NumberInput
            value={setting.slowPeriod}
            min={2}
            max={250}
            onChange={(slowPeriod) => onChange({ ...setting, slowPeriod })}
          />
        </Field>
        <Field label="Signal">
          <NumberInput
            value={setting.signalPeriod}
            min={1}
            max={99}
            onChange={(signalPeriod) => onChange({ ...setting, signalPeriod })}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Field label="Source">
          <SourceSelect
            value={setting.source}
            onChange={(source) => onChange({ ...setting, source })}
          />
        </Field>
        <Field label="Width">
          <LineWidthSelect
            value={setting.lineWidth}
            onChange={(lineWidth) => onChange({ ...setting, lineWidth })}
          />
        </Field>
        <Field label="MACD">
          <ColorInput
            value={setting.macdColor}
            onChange={(macdColor) => onChange({ ...setting, macdColor })}
          />
        </Field>
        <Field label="Signal">
          <ColorInput
            value={setting.signalColor}
            onChange={(signalColor) => onChange({ ...setting, signalColor })}
          />
        </Field>
      </div>
    </div>
  );
}

function VisibilityCheckbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label
      className="indicator-checkbox flex h-8 w-7 cursor-pointer items-center justify-center"
      title={label}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="sr-only"
        aria-label={label}
      />
      <span
        className={`flex h-5 w-5 items-center justify-center rounded border transition hover:border-(--accent) motion-safe:active:scale-90 ${
          checked
            ? 'border-(--muted) bg-(--selected) text-white'
            : 'border-[#748094] bg-transparent text-transparent'
        }`}
      >
        <CheckIcon />
      </span>
    </label>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-semibold uppercase text-(--muted)">
      {label}
      {children}
    </label>
  );
}

function SourceSelect({
  value,
  isVolumeMa = false,
  onChange,
}: {
  value: IndicatorPriceSource;
  isVolumeMa?: boolean;
  onChange: (value: IndicatorPriceSource) => void;
}) {
  if (isVolumeMa) {
    return (
      <Dropdown
        label="Source"
        className="source-picker"
        disabled
        value="volume"
        options={[{ value: 'volume', label: 'Volume' }]}
      />
    );
  }
  return (
    <Dropdown
      label="Source"
      className="source-picker"
      value={value}
      options={PRICE_SOURCE_OPTIONS}
      onChange={onChange}
    />
  );
}

const lineWidths = LINE_WIDTH_OPTIONS.map((value) => ({
  value,
  label: value + ' px',
  content: (
    <>
      <LineWidthPreview lineWidth={value} />
      <span>{value} px</span>
    </>
  ),
}));

function LineWidthSelect({
  value,
  onChange,
}: {
  value: 1 | 2 | 3 | 4;
  onChange: (value: 1 | 2 | 3 | 4) => void;
}) {
  return (
    <Dropdown
      label="Line width"
      value={value}
      options={lineWidths}
      trigger={
        <>
          <LineWidthPreview lineWidth={value} />
          <span className="sr-only">{value} px</span>
        </>
      }
      onChange={onChange}
    />
  );
}

function LineWidthPreview({ lineWidth }: { lineWidth: 1 | 2 | 3 | 4 }) {
  return (
    <span
      className="block w-10 rounded-full bg-current"
      style={{ height: lineWidth }}
      aria-hidden="true"
    />
  );
}

function NumberInput({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <input
      type="number"
      value={value}
      min={min}
      max={max}
      onChange={(event) => onChange(clampPeriod(Number(event.target.value), min, max))}
      className="h-8 w-full rounded border border-(--control-line) bg-(--raised) px-2.5 text-sm font-semibold text-(--secondary) outline-none transition-colors hover:border-(--muted) hover:text-white focus:border-(--accent) focus:text-white"
    />
  );
}

function ColorInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <input
      type="color"
      aria-label="Line color"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-8 w-8 cursor-pointer rounded border border-(--control-line) bg-(--raised) p-0.5 transition hover:border-(--muted) focus:border-(--accent) motion-safe:active:scale-90"
    />
  );
}

function GearIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M11.49 2.17a1 1 0 00-2 0l-.08.88a7.94 7.94 0 00-1.32.55l-.68-.57a1 1 0 00-1.41.07L4.6 4.5a1 1 0 00-.07 1.41l.57.68c-.22.42-.4.86-.55 1.32l-.88.08a1 1 0 000 2l.88.08c.15.46.33.9.55 1.32l-.57.68a1 1 0 00.07 1.41l1.4 1.4a1 1 0 001.41.07l.68-.57c.42.22.86.4 1.32.55l.08.88a1 1 0 002 0l.08-.88c.46-.15.9-.33 1.32-.55l.68.57a1 1 0 001.41-.07l1.4-1.4a1 1 0 00.07-1.41l-.57-.68c.22-.42.4-.86.55-1.32l.88-.08a1 1 0 000-2l-.88-.08a7.94 7.94 0 00-.55-1.32l.57-.68a1 1 0 00-.07-1.41l-1.4-1.4a1 1 0 00-1.41-.07l-.68.57c-.42-.22-.86-.4-1.32-.55l-.08-.88zM10.5 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M6.22 5.22a.75.75 0 011.06 0L10 7.94l2.72-2.72a.75.75 0 111.06 1.06L11.06 9l2.72 2.72a.75.75 0 11-1.06 1.06L10 10.06l-2.72 2.72a.75.75 0 01-1.06-1.06L8.94 9 6.22 6.28a.75.75 0 010-1.06z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M7.22 4.22a.75.75 0 011.06 0l5.25 5.25a.75.75 0 010 1.06l-5.25 5.25a.75.75 0 11-1.06-1.06L11.94 10 7.22 5.28a.75.75 0 010-1.06z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M16.7 5.3a1 1 0 010 1.4l-7.25 7.25a1 1 0 01-1.4 0L4 9.9a1 1 0 111.4-1.4l3.35 3.34L15.3 5.3a1 1 0 011.4 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}
