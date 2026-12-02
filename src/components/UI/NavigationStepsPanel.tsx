import React, { useState, useRef, useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useMapStore } from '../../store/useMapStore';
import { getReadableLocationName } from '../../utils/searchMarkerUtils';
import { MobileFloorSwitcher } from './MobileFloorSwitcher';
import type { ParsedRouteStep } from '../../utils/routeUtils';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  TurnLeftIcon,
  TurnRightIcon,
  TurnSlightLeftIcon,
  TurnSlightRightIcon,
  StairsIcon,
  ElevatorIcon,
  BuildingIcon,
  WheelchairIcon,
  CompassIcon,
  LocationPinIcon,
  CheckIcon,
  CopyIcon,
  QrCodeIcon,
  DotsHorizontalIcon,
  RestartIcon,
} from './Icons';

function getStepIcon(step: ParsedRouteStep): React.FC<{ className?: string }> {
  switch (step.maneuverType) {
    case 'depart':
      return ArrowRightIcon;
    case 'arrive':
      return LocationPinIcon;
    case 'elevator':
      return ElevatorIcon;
    case 'stairs':
      return StairsIcon;
    case 'building-enter':
    case 'outdoor-exit':
      return BuildingIcon;
    case 'turn-left':
      return TurnLeftIcon;
    case 'turn-right':
      return TurnRightIcon;
    case 'slight-left':
      return TurnSlightLeftIcon;
    case 'slight-right':
      return TurnSlightRightIcon;
    case 'straight':
    default:
      return ArrowRightIcon;
  }
}

export const NavigationStepsPanel: React.FC = () => {
  const {
    originLocation,
    destinationLocation,
    isAccessiblePath,
    isHeadingAligned,
    isCalculatingDirections,
    activeDirections,
    activeRouteSummary,
    activeStepIndex,
    setActiveStepIndex,
    setDirectionsMode,
    setIsAccessiblePath,
    toggleHeadingAligned,
    clearDirections,
    openQrModal,
    floorStacks,
    floors,
    selectedBuildingId,
    selectedFloorId,
  } = useMapStore(
    useShallow((s) => ({
      originLocation: s.originLocation,
      destinationLocation: s.destinationLocation,
      isAccessiblePath: s.isAccessiblePath,
      isHeadingAligned: s.isHeadingAligned,
      isCalculatingDirections: s.isCalculatingDirections,
      activeDirections: s.activeDirections,
      activeRouteSummary: s.activeRouteSummary,
      activeStepIndex: s.activeStepIndex,
      setActiveStepIndex: s.setActiveStepIndex,
      setDirectionsMode: s.setDirectionsMode,
      setIsAccessiblePath: s.setIsAccessiblePath,
      toggleHeadingAligned: s.toggleHeadingAligned,
      clearDirections: s.clearDirections,
      openQrModal: s.openQrModal,
      floorStacks: s.floorStacks,
      floors: s.floors,
      selectedBuildingId: s.selectedBuildingId,
      selectedFloorId: s.selectedFloorId,
    }))
  );

  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement>(null);
  const mobileShareMenuRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const legChipRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const steps = activeRouteSummary?.steps ?? [];
  const legs = activeRouteSummary?.legs ?? [];

  const activeLegIndex = legs.findIndex(
    (leg) => activeStepIndex >= leg.startStepIndex && activeStepIndex <= leg.endStepIndex
  );

  useEffect(() => {
    const el = stepRefs.current[activeStepIndex];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeStepIndex]);

  useEffect(() => {
    if (activeLegIndex >= 0) {
      const chip = legChipRefs.current[activeLegIndex];
      chip?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeLegIndex]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideDesktop = shareMenuRef.current?.contains(target) ?? false;
      const insideMobile = mobileShareMenuRef.current?.contains(target) ?? false;
      if (!insideDesktop && !insideMobile) {
        setIsShareMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const originName = getReadableLocationName(originLocation, 'Start Location');
  const destName = getReadableLocationName(destinationLocation, 'Destination');

  const originId =
    originLocation?.name ||
    originLocation?.displayName ||
    originLocation?.title ||
    originLocation?.externalId ||
    originLocation?.id ||
    originName;

  const destId =
    destinationLocation?.name ||
    destinationLocation?.displayName ||
    destinationLocation?.title ||
    destinationLocation?.externalId ||
    destinationLocation?.id ||
    destName;

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?from=${encodeURIComponent(originId)}&to=${encodeURIComponent(destId)}${isAccessiblePath ? '&accessible=1' : ''}`
      : 'https://fanshawec.ca';

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
    }
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
      setIsShareMenuOpen(false);
    }, 1800);
  };

  if (isCalculatingDirections && steps.length === 0) {
    return (
      <div className="flex flex-col w-full text-gray-900 animate-fadeIn py-6 items-center justify-center gap-2.5">
        <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold text-gray-600">Calculating indoor route...</span>
      </div>
    );
  }

  if (steps.length === 0 || !activeDirections) {
    return (
      <div className="flex flex-col w-full text-gray-900 animate-fadeIn">
        <div className="flex items-center justify-between w-full pb-3">
          <button
            onClick={() => setDirectionsMode('setup')}
            className="flex items-center gap-1.5 text-sm font-extrabold text-gray-700 hover:text-gray-900 cursor-pointer px-2 py-1 rounded-lg hover:bg-gray-100 transition"
          >
            <ArrowLeftIcon className="w-4 h-4 text-gray-700" />
            <span>Back</span>
          </button>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center flex flex-col items-center gap-2">
          <span className="text-sm font-bold text-amber-900">No indoor route found</span>
          <p className="text-xs text-amber-700 leading-relaxed">
            Try choosing a nearby entrance or toggling the Accessible Route option in Directions.
          </p>
          <button
            onClick={() => setDirectionsMode('setup')}
            className="mt-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            Edit Route
          </button>
        </div>
      </div>
    );
  }

  const formattedDist = activeRouteSummary?.formattedDistance ?? '...';
  const totalMinutes = activeRouteSummary?.estimatedMinutes ?? 1;

  const currentStep = steps[activeStepIndex] || steps[0];
  const nextStep = steps[activeStepIndex + 1];
  const CurrentIcon = getStepIcon(currentStep);
  const isLastStep = activeStepIndex === steps.length - 1;
  const progressPercent = steps.length > 1 ? (activeStepIndex / (steps.length - 1)) * 100 : 100;

  const handleStepChange = (newIndex: number) => {
    if (newIndex >= 0 && newIndex < steps.length) {
      setActiveStepIndex(newIndex);
    }
  };

  const selectedBuilding = floorStacks.find((fs) => fs.id === selectedBuildingId);
  const selectedFloor = floors.find((f) => f.id === selectedFloorId);
  const currentBldgLabel = currentStep?.buildingName || selectedBuilding?.name || 'Campus';
  const currentFloorLabel = currentStep?.floorName || selectedFloor?.name || 'Ground';

  const renderLegStrip = (compact = false) => {
    if (legs.length <= 1) return null;
    return (
      <div
        className={`flex items-center gap-1 overflow-x-auto no-scrollbar py-1 ${compact ? 'max-w-full px-1' : 'w-full'
          }`}
      >
        {legs.map((leg, idx) => {
          const isActiveLeg = idx === activeLegIndex;
          const isCompletedLeg = activeLegIndex > idx;
          const shortFloor = leg.isOutdoor
            ? 'Walkway'
            : leg.floorName
              .replace(/^Floor\s+/i, 'L')
              .replace(/^Level\s+/i, 'L')
              .replace(/Ground.*/i, 'G');

          return (
            <React.Fragment key={`${leg.buildingId}-${leg.floorId}-${idx}`}>
              <button
                ref={(el) => {
                  legChipRefs.current[idx] = el;
                }}
                onClick={() => handleStepChange(leg.startStepIndex)}
                title={`Jump to ${leg.buildingName} • ${leg.floorName}`}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition cursor-pointer flex-shrink-0 border ${isActiveLeg
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : isCompletedLeg
                      ? 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
                      : compact
                        ? 'bg-slate-800/90 text-slate-200 border-slate-700 hover:bg-slate-700'
                        : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'
                  }`}
              >
                <span>{leg.isOutdoor ? 'Outdoor' : leg.buildingCode}</span>
                <span className="opacity-60">·</span>
                <span>{shortFloor}</span>
              </button>
              {idx < legs.length - 1 && (
                <span
                  className={`text-[10px] font-bold flex-shrink-0 select-none ${compact ? 'text-slate-300' : 'text-gray-400'
                    }`}
                >
                  {leg.transitionDirection === 'up'
                    ? '↑'
                    : leg.transitionDirection === 'down'
                      ? '↓'
                      : '→'}
                </span>
              )}
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* DESKTOP SIDEBAR VIEW (MD screens and up) */}
      <div className="hidden md:flex flex-col w-full text-gray-900 animate-fadeIn">
        {/* Header Bar */}
        <div className="flex items-center justify-between w-full pb-1.5">
          <button
            onClick={() => setDirectionsMode('setup')}
            className="flex items-center gap-1.5 text-sm font-extrabold text-gray-700 hover:text-gray-900 cursor-pointer px-2 py-1 rounded-lg hover:bg-gray-100 transition"
          >
            <ArrowLeftIcon className="w-4 h-4 text-gray-700" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-1">
            {/* Heading-Up vs North-Up Map Alignment Toggle */}
            <button
              onClick={toggleHeadingAligned}
              title={
                isHeadingAligned
                  ? 'Map auto-rotates to match walking direction (click for North-up)'
                  : 'Map locked North-up (click to align with walking direction)'
              }
              className={`px-2 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 border transition cursor-pointer ${isHeadingAligned
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'
                }`}
            >
              <CompassIcon className="w-3.5 h-3.5" />
              <span>{isHeadingAligned ? 'Heading Up' : 'North Up'}</span>
            </button>

            {(activeRouteSummary?.usesStairs || isAccessiblePath) && (
              <button
                onClick={() => setIsAccessiblePath(!isAccessiblePath)}
                title={
                  isAccessiblePath
                    ? 'Accessible route active (click for standard)'
                    : 'Switch to elevator / accessible route'
                }
                className={`px-2 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 border transition cursor-pointer ${isAccessiblePath
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                  }`}
              >
                <WheelchairIcon className="w-3.5 h-3.5" />
                <span>{isAccessiblePath ? 'Elevator' : 'No stairs'}</span>
              </button>
            )}

            <div className="relative" ref={shareMenuRef}>
              <button
                onClick={() => setIsShareMenuOpen(!isShareMenuOpen)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-600 transition cursor-pointer"
                title="Options"
              >
                <DotsHorizontalIcon className="w-5 h-5" />
              </button>

              {isShareMenuOpen && (
                <div className="absolute right-0 top-8 z-50 w-52 bg-white border border-gray-200/90 rounded-2xl shadow-xl p-1.5 flex flex-col gap-1 animate-fadeIn ring-1 ring-black/5">
                  <button
                    onClick={handleCopyLink}
                    className="w-full text-left px-3 py-2 hover:bg-gray-100/80 rounded-xl flex items-center gap-2 text-xs font-bold text-gray-800 transition cursor-pointer"
                  >
                    {copied ? (
                      <CheckIcon className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <CopyIcon className="w-4 h-4" />
                    )}
                    <span>{copied ? 'Link Copied!' : 'Copy link'}</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsShareMenuOpen(false);
                      openQrModal(shareUrl);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-gray-100/80 rounded-xl flex items-center gap-2 text-xs font-bold text-gray-800 transition cursor-pointer"
                  >
                    <QrCodeIcon className="w-4 h-4" />
                    <span>QR code</span>
                  </button>
                  <button
                    onClick={clearDirections}
                    className="w-full text-left px-3 py-2 hover:bg-red-50 text-red-600 rounded-xl flex items-center gap-2 text-xs font-bold transition cursor-pointer"
                  >
                    <span>Exit navigation</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Route summary header */}
        <div className="flex items-baseline justify-between gap-2 my-0.5">
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-semibold text-gray-500 truncate">
              {originName} → {destName}
            </span>
            <h2 className="text-lg font-extrabold text-gray-900 tracking-tight">
              {totalMinutes} {totalMinutes === 1 ? 'min' : 'mins'}{' '}
              <span className="text-xs font-semibold text-gray-500">({formattedDist})</span>
            </h2>
          </div>
          <span className="text-[11px] font-extrabold text-blue-700 bg-blue-50 border border-blue-200/70 px-2.5 py-0.5 rounded-full flex-shrink-0">
            Step {activeStepIndex + 1} of {steps.length}
          </span>
        </div>

        {/* Active Step Spotlight Card (mirrors the bold highlighted path segment on map) */}
        <div
          className={`mt-1.5 rounded-2xl p-3 border shadow-xs flex flex-col gap-1.5 ${currentStep.isFloorChange
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : currentStep.isBuildingChange
                ? 'bg-teal-50 border-teal-300 text-teal-950'
                : 'bg-blue-600 text-white border-blue-700'
            }`}
        >
          <div className="flex items-start gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 font-black text-sm ${currentStep.isFloorChange
                  ? 'bg-amber-500 text-white'
                  : currentStep.isBuildingChange
                    ? 'bg-teal-600 text-white'
                    : 'bg-white text-blue-700'
                }`}
            >
              <CurrentIcon className="w-5 h-5" />
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[10px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded ${currentStep.isFloorChange
                      ? 'bg-amber-200/80 text-amber-900'
                      : currentStep.isBuildingChange
                        ? 'bg-teal-200/80 text-teal-900'
                        : 'bg-white/20 text-white'
                    }`}
                >
                  Marker #{activeStepIndex + 1}
                </span>
                <span
                  className={`text-[10px] font-semibold truncate ${currentStep.isFloorChange || currentStep.isBuildingChange
                      ? 'opacity-80'
                      : 'text-blue-100'
                    }`}
                >
                  {currentStep.buildingName} • {currentStep.floorName}
                </span>
              </div>
              <span className="text-sm font-extrabold leading-snug mt-0.5">
                {currentStep.instruction}
              </span>
              {currentStep.subtext && (
                <span
                  className={`text-xs font-medium mt-0.5 leading-snug ${currentStep.isFloorChange
                      ? 'text-amber-900/90'
                      : currentStep.isBuildingChange
                        ? 'text-teal-900/90'
                        : 'text-blue-100'
                    }`}
                >
                  {currentStep.subtext}
                </span>
              )}
            </div>
          </div>

          {nextStep && (
            <div
              className={`pt-1.5 mt-0.5 border-t text-[11px] font-semibold flex items-center justify-between gap-2 ${currentStep.isFloorChange
                  ? 'border-amber-200 text-amber-900'
                  : currentStep.isBuildingChange
                    ? 'border-teal-200 text-teal-900'
                    : 'border-white/20 text-blue-50'
                }`}
            >
              <span className="truncate">Then: {nextStep.instruction}</span>
              <span className="opacity-80 flex-shrink-0">#{nextStep.index + 1}</span>
            </div>
          )}
        </div>

        {/* Interactive Multi-Building / Multi-Level Leg Strip */}
        {legs.length > 1 && (
          <div className="mt-2 bg-gray-50/90 border border-gray-200/70 rounded-2xl px-2 py-1">
            {renderLegStrip(false)}
          </div>
        )}

        <hr className="border-gray-100 my-2" />

        {/* Numbered All-Steps List (1:1 match with numbered dots along map route line) */}
        <div className="relative flex flex-col gap-2.5 py-0.5 max-h-[36vh] overflow-y-auto pr-1">
          {legs.map((leg, legIdx) => {
            const isCurrentLeg = legIdx === activeLegIndex;
            return (
              <div key={`leg-${legIdx}`} className="flex flex-col gap-1.5">
                {legs.length > 1 && (
                  <div
                    className={`sticky top-0 z-10 flex items-center justify-between px-2.5 py-1 rounded-xl text-[11px] font-extrabold backdrop-blur-sm border ${leg.isOutdoor
                        ? 'bg-teal-50/95 text-teal-900 border-teal-200/80'
                        : isCurrentLeg
                          ? 'bg-slate-800/95 text-white border-slate-700'
                          : 'bg-gray-100/95 text-gray-700 border-gray-200/80'
                      }`}
                  >
                    <span className="truncate">{leg.buildingName}</span>
                    <span className="opacity-85 flex-shrink-0">{leg.floorName}</span>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  {leg.steps.map((step) => {
                    const StepIcon = getStepIcon(step);
                    const isActive = step.index === activeStepIndex;
                    const isCompleted = step.index < activeStepIndex;
                    const isVerticalCard = step.isFloorChange;
                    const isBuildingCard = step.isBuildingChange && !step.isFloorChange;

                    let cardClasses =
                      'bg-transparent border-transparent text-gray-900 hover:bg-gray-50';
                    if (isActive) {
                      cardClasses = isVerticalCard
                        ? 'bg-amber-50 border-amber-400 text-amber-950 shadow-xs ring-1 ring-amber-400/30'
                        : isBuildingCard
                          ? 'bg-teal-50 border-teal-400 text-teal-950 shadow-xs ring-1 ring-teal-400/30'
                          : 'bg-blue-50 border-blue-500/50 text-blue-950 shadow-xs ring-1 ring-blue-500/20';
                    } else if (isCompleted) {
                      cardClasses =
                        'bg-transparent border-transparent text-gray-400 hover:bg-gray-50 opacity-75';
                    } else if (isVerticalCard) {
                      cardClasses =
                        'bg-amber-50/50 border-amber-200/70 text-amber-950 hover:bg-amber-50';
                    } else if (isBuildingCard) {
                      cardClasses =
                        'bg-teal-50/50 border-teal-200/70 text-teal-950 hover:bg-teal-50';
                    }

                    const numberBadgeClasses = isActive
                      ? isVerticalCard
                        ? 'bg-amber-600 text-white'
                        : isBuildingCard
                          ? 'bg-teal-600 text-white'
                          : 'bg-blue-600 text-white'
                      : isCompleted
                        ? 'bg-slate-200 text-slate-600'
                        : isVerticalCard
                          ? 'bg-amber-100 text-amber-900'
                          : isBuildingCard
                            ? 'bg-teal-100 text-teal-900'
                            : 'bg-slate-100 text-slate-800';

                    return (
                      <button
                        key={step.index}
                        ref={(el) => {
                          stepRefs.current[step.index] = el;
                        }}
                        onClick={() => handleStepChange(step.index)}
                        className={`w-full text-left transition rounded-2xl p-2.5 flex items-start gap-2.5 cursor-pointer border ${cardClasses}`}
                      >
                        {/* Step Number Badge matching numbered dot on map line */}
                        <span
                          className={`w-6 h-6 rounded-full text-[11px] font-black flex items-center justify-center flex-shrink-0 mt-0.5 ${numberBadgeClasses}`}
                        >
                          {isCompleted ? '✓' : step.index + 1}
                        </span>

                        <div className="flex flex-col flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[13px] font-bold leading-snug">
                              {step.instruction}
                            </span>
                            <StepIcon className="w-4 h-4 opacity-70 flex-shrink-0" />
                          </div>

                          {step.subtext && (
                            <span className="text-[11px] font-medium text-gray-500 mt-0.5 leading-snug">
                              {step.subtext}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Control Buttons */}
        <div className="flex items-center gap-2.5 w-full mt-2.5 pt-2.5 border-t border-gray-100">
          {!isLastStep ? (
            <>
              <button
                onClick={() => handleStepChange(activeStepIndex - 1)}
                disabled={activeStepIndex === 0}
                className={`py-2.5 px-4 rounded-2xl border flex items-center justify-center font-bold text-sm transition cursor-pointer ${activeStepIndex === 0
                    ? 'bg-gray-100 border-gray-200 text-gray-300 cursor-not-allowed'
                    : 'bg-[#f0f0f2] border-transparent hover:bg-gray-200 text-gray-800 active:scale-95 shadow-xs'
                  }`}
                title="Previous step"
              >
                <ArrowLeftIcon className="w-5 h-5 text-gray-700" />
              </button>

              <button
                onClick={() => handleStepChange(activeStepIndex + 1)}
                disabled={activeStepIndex === steps.length - 1}
                className="flex-1 py-2.5 px-4 rounded-2xl border border-transparent bg-[#1d4ed8] hover:bg-[#1e40af] text-white flex items-center justify-center gap-1.5 font-bold text-sm transition cursor-pointer active:scale-95 shadow-sm"
                title="Next step"
              >
                <span>Next Step</span>
                <ArrowRightIcon className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => handleStepChange(0)}
                className="w-12 py-2.5 bg-gray-100 hover:bg-gray-200 active:scale-95 text-gray-700 rounded-2xl flex items-center justify-center transition cursor-pointer flex-shrink-0"
                title="Restart navigation"
              >
                <RestartIcon className="w-5 h-5 text-gray-700" />
              </button>
              <button
                onClick={clearDirections}
                className="flex-1 py-2.5 px-4 bg-[#1d4ed8] hover:bg-[#1e40af] active:scale-95 text-white font-bold text-sm rounded-2xl flex items-center justify-center transition cursor-pointer shadow-sm"
              >
                I&apos;m done
              </button>
            </>
          )}
        </div>
      </div>

      {/* MOBILE PHONE NAVIGATION VIEW (< 768px) */}
      <div className="block md:hidden pointer-events-none animate-fadeIn">
        {/* 1. FLOATING TOP MANEUVER CARD + FLOOR SWITCHER */}
        <div className="fixed top-3 left-3 right-3 z-30 pointer-events-none flex flex-col gap-2">
        <div className="pointer-events-auto bg-white rounded-2xl p-3.5 shadow-xl border border-gray-100/90 flex flex-col gap-2">
          <div className="flex items-center justify-between w-full">
            <button
              onClick={() => setDirectionsMode('setup')}
              className="flex items-center gap-1 text-xs font-bold text-gray-700 hover:text-gray-900 cursor-pointer py-1 px-1 rounded-lg transition"
            >
              <ArrowLeftIcon className="w-4 h-4 text-gray-700" />
              <span className="text-sm font-semibold">Back</span>
            </button>

            <div className="flex items-center gap-1.5">
              {/* Mobile Heading-Up vs North-Up Toggle */}
              <button
                onClick={toggleHeadingAligned}
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 border cursor-pointer ${isHeadingAligned
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-gray-100 text-gray-700 border-gray-200'
                  }`}
              >
                <CompassIcon className="w-3 h-3" />
                <span>{isHeadingAligned ? 'Heading' : 'North'}</span>
              </button>

              <span className="text-[11px] font-extrabold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                #{activeStepIndex + 1} / {steps.length}
              </span>

              <div className="relative" ref={mobileShareMenuRef}>
                <button
                  onClick={() => setIsShareMenuOpen(!isShareMenuOpen)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                  title="Options"
                >
                  <DotsHorizontalIcon className="w-5 h-5" />
                </button>

                {isShareMenuOpen && (
                  <div className="absolute right-0 top-9 z-50 w-56 bg-white border border-gray-200/90 rounded-2xl shadow-xl p-1.5 flex flex-col gap-1 ring-1 ring-black/5">
                    {(activeRouteSummary?.usesStairs || isAccessiblePath) && (
                      <button
                        onClick={() => {
                          setIsAccessiblePath(!isAccessiblePath);
                          setIsShareMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2.5 hover:bg-gray-100/80 rounded-xl flex items-center gap-3 transition cursor-pointer"
                      >
                        <div className="p-2 rounded-lg bg-blue-50 text-blue-600 flex-shrink-0">
                          <WheelchairIcon className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold text-gray-900">
                          {isAccessiblePath ? 'Switch to standard route' : 'Use elevator (no stairs)'}
                        </span>
                      </button>
                    )}

                    <button
                      onClick={handleCopyLink}
                      className="w-full text-left px-3 py-2.5 hover:bg-gray-100/80 rounded-xl flex items-center gap-3 transition cursor-pointer"
                    >
                      <div className="p-2 rounded-lg bg-gray-100 text-gray-700 flex-shrink-0">
                        {copied ? (
                          <CheckIcon className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <CopyIcon className="w-4 h-4" />
                        )}
                      </div>
                      <span className="text-xs font-bold text-gray-900">
                        {copied ? 'Link Copied!' : 'Copy directions link'}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        setIsShareMenuOpen(false);
                        openQrModal(shareUrl);
                      }}
                      className="w-full text-left px-3 py-2.5 hover:bg-gray-100/80 rounded-xl flex items-center gap-3 transition cursor-pointer"
                    >
                      <div className="p-2 rounded-lg bg-gray-100 text-gray-700 flex-shrink-0">
                        <QrCodeIcon className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold text-gray-900">QR code</span>
                    </button>

                    <button
                      onClick={clearDirections}
                      className="w-full text-left px-3 py-2 hover:bg-red-50 text-red-600 rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      Exit navigation
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Main Maneuver Banner */}
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-xs ${currentStep.isFloorChange
                  ? 'bg-amber-500 text-white'
                  : currentStep.isBuildingChange
                    ? 'bg-teal-600 text-white'
                    : 'bg-blue-600 text-white'
                }`}
            >
              <CurrentIcon className="w-6 h-6" />
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <h3 className="font-extrabold text-[15px] text-gray-900 leading-snug">
                {currentStep.instruction}
              </h3>
              {currentStep.subtext && (
                <span className="text-xs text-gray-600 font-semibold mt-0.5 leading-snug">
                  {currentStep.subtext}
                </span>
              )}
            </div>
          </div>

          {/* Upcoming step preview */}
          {nextStep && (
            <div
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center justify-between gap-2 ${nextStep.isFloorChange
                  ? 'bg-amber-50 border-amber-200/80 text-amber-900'
                  : nextStep.isBuildingChange
                    ? 'bg-teal-50 border-teal-200/80 text-teal-900'
                    : 'bg-slate-50 border-slate-200/80 text-slate-700'
                }`}
            >
              <span className="truncate">Then: {nextStep.instruction}</span>
              <span className="text-[10px] opacity-75 flex-shrink-0">#{nextStep.index + 1}</span>
            </div>
          )}
        </div>
        <MobileFloorSwitcher orientation="horizontal" className="self-end" />
        </div>

        {/* 2 & 3. FLOATING BOTTOM CONTAINER (LEG STRIP / BADGE + SHEET) */}
        <div className="fixed bottom-3 left-3 right-3 z-30 pointer-events-auto flex flex-col items-center gap-2 font-sans">
          {legs.length > 1 ? (
            <div className="max-w-full bg-slate-900/92 text-white px-2.5 py-1 rounded-2xl shadow-lg border border-slate-700/70 backdrop-blur-md">
              {renderLegStrip(true)}
            </div>
          ) : (
            <div className="bg-[#2b3545]/95 text-white px-4 py-1.5 rounded-xl text-xs font-semibold shadow-lg flex items-center gap-2 border border-slate-700/60 backdrop-blur-md">
              <span>{currentBldgLabel}</span>
              <span className="text-slate-400 font-normal">|</span>
              <span>{currentFloorLabel}</span>
            </div>
          )}

          {/* FLOATING BOTTOM SHEET CARD */}
          <div className="w-full bg-white rounded-[26px] p-4 shadow-2xl border border-gray-100 flex flex-col gap-2.5">
            {/* Progress Timeline Slider */}
            <div className="relative w-full py-1.5 flex items-center justify-between">
              <div className="absolute left-1 right-1 top-1/2 -translate-y-1/2 h-1.5 bg-gray-200 rounded-full z-0 pointer-events-none" />
              <div
                className="absolute left-1 top-1/2 -translate-y-1/2 h-1.5 bg-blue-600 rounded-full z-0 transition-all duration-300 pointer-events-none"
                style={{ width: `${progressPercent}%` }}
              />
              <input
                type="range"
                min={0}
                max={Math.max(1, steps.length - 1)}
                value={activeStepIndex}
                onChange={(e) => handleStepChange(Number(e.target.value))}
                className="absolute inset-0 w-full opacity-0 cursor-pointer z-20"
              />
              <div className="relative z-10 w-3.5 h-3.5 rounded-full border-2 border-gray-400 bg-white shadow-sm pointer-events-none flex-shrink-0" />

              {isLastStep ? (
                <div className="relative z-10 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md scale-110 pointer-events-none flex-shrink-0">
                  <CheckIcon className="w-3.5 h-3.5 text-white stroke-[3]" />
                </div>
              ) : (
                <div className="relative z-10 w-4 h-4 rounded-full border border-gray-400 bg-white flex items-center justify-center pointer-events-none flex-shrink-0 shadow-xs">
                  <div className="w-1.5 h-1.5 rounded-full bg-gray-600" />
                </div>
              )}
            </div>

            {/* Status & Destination Text */}
            <div className="flex items-baseline justify-between gap-2 mt-0.5">
              <div className="flex flex-col min-w-0">
                <span className="text-xs text-gray-500 font-medium leading-tight truncate">
                  Directions to {destName}
                </span>
                <h2 className="text-lg font-extrabold text-gray-900 tracking-tight mt-0.5">
                  {isLastStep
                    ? 'You have arrived'
                    : `${totalMinutes} ${totalMinutes === 1 ? 'min' : 'mins'} (${formattedDist})`}
                </h2>
              </div>
              <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg flex-shrink-0">
                {currentBldgLabel} • {currentFloorLabel}
              </span>
            </div>

            {/* Action Control Buttons Row */}
            <div className="flex items-center gap-3 w-full mt-1">
              {!isLastStep ? (
                <>
                  <button
                    onClick={() => handleStepChange(activeStepIndex - 1)}
                    disabled={activeStepIndex === 0}
                    className="py-3 px-4 bg-white border border-gray-200 hover:bg-gray-50 active:bg-gray-100 rounded-2xl flex items-center justify-center transition shadow-sm cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Previous Step"
                  >
                    <ArrowLeftIcon className="w-5 h-5 text-gray-700" />
                  </button>

                  <button
                    onClick={() => handleStepChange(activeStepIndex + 1)}
                    disabled={activeStepIndex === steps.length - 1}
                    className="flex-1 py-3 bg-[#1d4ed8] hover:bg-[#1e40af] active:scale-95 text-white font-bold text-sm rounded-2xl flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Next Step"
                  >
                    <span>Next Step</span>
                    <ArrowRightIcon className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => handleStepChange(0)}
                    className="w-12 py-3 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 text-gray-700 rounded-2xl flex items-center justify-center transition cursor-pointer flex-shrink-0"
                    title="Restart Navigation"
                  >
                    <RestartIcon className="w-5 h-5 text-gray-700" />
                  </button>

                  <button
                    onClick={clearDirections}
                    className="flex-1 py-3 bg-[#1d4ed8] hover:bg-[#1e40af] active:scale-95 text-white font-extrabold text-sm rounded-2xl flex items-center justify-center transition cursor-pointer shadow-sm"
                  >
                    I&apos;m done
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
