import React, { useState, useRef, useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useMapStore } from '../../store/useMapStore';
import { getItemCategoryInfo } from './SearchResults';
import { getReadableLocationName } from '../../utils/searchMarkerUtils';
import { extractFloorFromItem } from '../../utils/routeUtils';
import {
  ShareIcon,
  ClearIcon,
  CopyIcon,
  QrCodeIcon,
  CheckIcon,
  WashroomIcon,
  ElevatorIcon,
  WalkingIcon,
} from './Icons';

export const LocationDetailsPanel: React.FC = () => {
  const {
    selectedLocation,
    setDirectionsMode,
    setStartFromHere,
    findNearestAmenity,
    closeLocationPanel,
    openQrModal,
  } = useMapStore(
    useShallow((s) => ({
      selectedLocation: s.selectedLocation,
      setDirectionsMode: s.setDirectionsMode,
      setStartFromHere: s.setStartFromHere,
      findNearestAmenity: s.findNearestAmenity,
      closeLocationPanel: s.closeLocationPanel,
      openQrModal: s.openQrModal,
    }))
  );

  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(event.target as Node)) {
        setIsShareMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!selectedLocation) return null;

  const title = getReadableLocationName(selectedLocation, 'Selected Location');
  const floor = extractFloorFromItem(selectedLocation);
  const buildingName = floor?.floorStack?.name || 'Campus Building';
  const floorName = floor?.name || 'Ground';

  const category = getItemCategoryInfo(selectedLocation);
  const CategoryIcon = category.icon;
  const description =
    typeof selectedLocation.description === 'string'
      ? selectedLocation.description.trim()
      : '';

  const locationId =
    selectedLocation.name ||
    selectedLocation.displayName ||
    selectedLocation.title ||
    selectedLocation.externalId ||
    selectedLocation.id ||
    title;

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?location=${encodeURIComponent(locationId)}`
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

  return (
    <div className="flex flex-col w-full text-gray-900 animate-fadeIn">
      {/* Top action row */}
      <div className="flex items-center justify-between w-full mb-2.5">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border ${category.colorClass}`}
        >
          <CategoryIcon className="w-3.5 h-3.5" />
          <span>{category.label}</span>
        </span>

        <div className="flex items-center gap-2 relative" ref={shareMenuRef}>
          <button
            onClick={() => setIsShareMenuOpen(!isShareMenuOpen)}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
              isShareMenuOpen
                ? 'bg-[#1d4ed8] text-white shadow-md'
                : 'bg-gray-100 hover:bg-gray-200/80 text-gray-600'
            }`}
            title="Share location"
          >
            <ShareIcon className="w-4 h-4" />
          </button>

          {isShareMenuOpen && (
            <div className="absolute right-0 top-11 z-50 w-56 bg-white border border-gray-200/90 rounded-2xl shadow-xl p-1.5 flex flex-col gap-1 animate-fadeIn ring-1 ring-black/5">
              <button
                onClick={handleCopyLink}
                className="w-full text-left px-3 py-2.5 hover:bg-gray-100/80 rounded-xl flex items-center gap-3 transition cursor-pointer group"
              >
                <div className="p-2 rounded-lg bg-gray-100 group-hover:bg-blue-100 text-gray-700 group-hover:text-blue-600 transition flex-shrink-0">
                  {copied ? (
                    <CheckIcon className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <CopyIcon className="w-4 h-4" />
                  )}
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-xs font-bold text-gray-900 leading-tight">
                    {copied ? 'Link Copied!' : 'Copy link'}
                  </span>
                  <span className="text-[10px] text-gray-500 font-medium truncate mt-0.5">
                    {copied ? 'Copied to clipboard' : 'Share direct room URL'}
                  </span>
                </div>
              </button>

              <button
                onClick={() => {
                  setIsShareMenuOpen(false);
                  openQrModal(shareUrl);
                }}
                className="w-full text-left px-3 py-2.5 hover:bg-gray-100/80 rounded-xl flex items-center gap-3 transition cursor-pointer group"
              >
                <div className="p-2 rounded-lg bg-gray-100 group-hover:bg-blue-100 text-gray-700 group-hover:text-blue-600 transition flex-shrink-0">
                  <QrCodeIcon className="w-4 h-4" />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-xs font-bold text-gray-900 leading-tight">QR code</span>
                  <span className="text-[10px] text-gray-500 font-medium truncate mt-0.5">
                    Send to phone camera
                  </span>
                </div>
              </button>
            </div>
          )}

          <button
            onClick={closeLocationPanel}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200/80 flex items-center justify-center text-gray-600 transition cursor-pointer"
            title="Close details"
          >
            <ClearIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Location Title & Building/Floor Subtitle */}
      <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight leading-tight">
        {title}
      </h2>
      <div className="text-xs sm:text-sm text-gray-600 font-semibold mt-1 flex items-center gap-1.5 flex-wrap">
        <span>{buildingName}</span>
        <span className="text-gray-300">•</span>
        <span>Floor: {floorName}</span>
      </div>

      {description && (
        <p className="text-xs text-gray-600 leading-relaxed mt-2">{description}</p>
      )}

      {/* Primary & Secondary Route CTAs */}
      <div className="grid grid-cols-5 gap-2 mt-4">
        <button
          onClick={() => setDirectionsMode('setup')}
          className="col-span-3 py-2.5 px-4 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-2xl font-bold text-sm shadow-md shadow-blue-500/20 active:scale-[0.99] transition cursor-pointer flex items-center justify-center gap-1.5"
        >
          <WalkingIcon className="w-4 h-4" />
          <span>Directions To</span>
        </button>

        <button
          onClick={() => setStartFromHere(selectedLocation)}
          className="col-span-2 py-2.5 px-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-2xl font-bold text-xs sm:text-[13px] active:scale-[0.99] transition cursor-pointer flex items-center justify-center"
          title="Use this location as your starting point"
        >
          Start Here
        </button>
      </div>

      {/* Find Nearest Essentials from this Location */}
      <div className="mt-4 pt-3 border-t border-gray-100">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 block mb-2">
          Find Nearest From Here
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => findNearestAmenity('Washroom')}
            className="px-3 py-2 rounded-xl bg-gray-50 hover:bg-emerald-50 border border-gray-200/80 hover:border-emerald-300 text-xs font-bold text-gray-700 hover:text-emerald-900 flex items-center gap-2 transition cursor-pointer"
          >
            <WashroomIcon className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
            <span className="truncate">Nearest Washroom</span>
          </button>
          <button
            onClick={() => findNearestAmenity('Elevator')}
            className="px-3 py-2 rounded-xl bg-gray-50 hover:bg-blue-50 border border-gray-200/80 hover:border-blue-300 text-xs font-bold text-gray-700 hover:text-blue-900 flex items-center gap-2 transition cursor-pointer"
          >
            <ElevatorIcon className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
            <span className="truncate">Nearest Elevator</span>
          </button>
        </div>
      </div>
    </div>
  );
};
