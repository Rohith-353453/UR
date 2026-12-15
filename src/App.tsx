import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { BottomCaptureDock } from './components/BottomCaptureDock';
import { HomeWidgetsPreview } from './components/HomeWidgetsPreview';
import { TopBar, type ViewMode } from './components/TopBar';
import { WallCanvas } from './components/WallCanvas';
import type { WallThemeMode } from './components/WallCardFrame';
import { ToastStack } from './components/common/ToastStack';
import { AccountModal } from './components/modals/AccountModal';
import { CameraCaptureModal } from './components/modals/CameraCaptureModal';
import { CardDetailModal } from './components/modals/CardDetailModal';
import {
  CreateCardSheet,
  type CreateCardDraft,
} from './components/modals/CreateCardSheet';
import { CustomizeNavModal } from './components/modals/CustomizeNavModal';
import { PasteImportModal } from './components/modals/PasteImportModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { VoiceRecorderSheet } from './components/modals/VoiceRecorderSheet';
import { useAuth } from './hooks/useAuth';
import { useCardsDatabase } from './hooks/useCardsDatabase';
import {
  useClipboardImport,
  type ClipboardCaptureData,
} from './hooks/useClipboardImport';
import type { VoiceRecordingResult } from './hooks/useMicrophone';
import { usePWAInstall } from './hooks/usePWAInstall';
import type {
  AnyWallCard,
  CardType,
  InterestCategory,
  NavTabConfig,
  ToastMessage,
  WallFilterId,
} from './types/card';
import {
  buildStarterPackCards,
  createCardObject,
  createId,
  findNextCardPosition,
  getResponsiveCardDimensions,
} from './utils/cardDefaults';
import { loadNavTabs, saveNavTabs } from './utils/navTabs';
import {
  compressImageToBlob,
  computeAdaptiveImageCardHeight,
  getImageDimensions,
} from './utils/mediaUtils';

type ActiveModal =
  | null
  | { kind: 'create' }
  | { kind: 'camera' }
  | { kind: 'voice' }
  | { kind: 'paste'; initialText: string }
  | { kind: 'settings' }
  | { kind: 'account' }
  | { kind: 'customize-nav' }
  | { kind: 'detail'; cardId: string };

export default function App() {
  const {
    canPromptInstall,
    isInstalled,
    isOnline,
    launchAction,
    sharedData,
    promptInstall,
    clearLaunchIntent,
  } = usePWAInstall();

  const {
    user,
    isSupabaseConfigured,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
  } = useAuth();

  const {
    cards,
    isLoading,
    vaultSettings,
    isVaultConfigured,
    isVaultUnlocked,
    maxZIndex,
    syncState,
    syncNow,
    addCard,
    attachMediaToCard,
    removeMediaBlob,
    addManyCards,
    updateCard,
    moveCard,
    resizeCard,
    bringToFront,
    deleteCard,
    toggleCardEncryption,
    configureVault,
    unlockVault,
    lockVault,
    encryptAllCards,
    disableVaultAndDecryptAll,
    loadCardMedia,
    arrangeWall,
    applyCardPositions,
    updateInterests,
    dismissOnboarding,
    setAutoEncryptNewCards,
    setCloudSyncEnabled,
    exportLocalBackup,
    clearAllLocalData,
  } = useCardsDatabase({
    userId: user?.id ?? null,
    isOnline,
  });

  const [viewMode, setViewMode] = useState<ViewMode>('wall');
  const [wallTheme, setWallTheme] = useState<WallThemeMode>(() => {
    try {
      const saved = localStorage.getItem('myspace_wall_theme');
      if (saved === 'solar' || saved === 'light' || saved === 'dark') {
        return saved;
      }
      return 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.uiTheme =
      wallTheme === 'light' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', wallTheme !== 'light');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        wallTheme === 'light'
          ? '#FFFFFF'
          : wallTheme === 'solar'
          ? '#FFDD3E'
          : '#0B0B09'
      );
    }
  }, [wallTheme]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<WallFilterId>('all');
  const [navTabs, setNavTabs] = useState<NavTabConfig[]>(() => loadNavTabs());
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const wallScrollRef = useRef<HTMLDivElement | null>(null);

  const notify = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'info') => {
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3000);
    },
    []
  );

  const changeWallTheme = useCallback((next: WallThemeMode) => {
    setWallTheme(next);
    try {
      localStorage.setItem('myspace_wall_theme', next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const scrollWallToCard = useCallback((x: number, y: number) => {
    window.requestAnimationFrame(() => {
      if (!wallScrollRef.current) return;
      wallScrollRef.current.scrollTo({
        left: Math.max(0, x - 20),
        top: Math.max(0, y - 24),
        behavior: 'smooth',
      });
    });
  }, []);

  const getWallViewportWidth = useCallback(
    () =>
      wallScrollRef.current?.clientWidth ||
      (typeof window !== 'undefined' ? window.innerWidth : 390),
    []
  );

  const getNextPlacement = useCallback(
    (type: CardType) => {
      const vw = getWallViewportWidth();
      const dims = getResponsiveCardDimensions(type, vw);
      const pos = findNextCardPosition(cards, dims.width, vw);
      return { ...pos, ...dims, isMobile: vw < 640 };
    },
    [cards, getWallViewportWidth]
  );

  const handleSavePhotoBlob = useCallback(
    async (
      blob: Blob,
      caption: string,
      source: 'camera' | 'gallery' | 'clipboard'
    ) => {
      const mediaId = createId('photo_media');
      const pos = getNextPlacement('photo');
      const dims = await getImageDimensions(blob);
      const adaptedHeight = dims
        ? computeAdaptiveImageCardHeight(
            pos.width,
            dims.width,
            dims.height,
            caption ? 104 : 82,
            180,
            pos.isMobile ? 410 : 540
          )
        : pos.height;

      const card = createCardObject({
        type: 'photo',
        title: caption || 'Photo Memory',
        x: pos.x,
        y: pos.y,
        width: pos.width,
        height: adaptedHeight,
        zIndex: maxZIndex + 1,
        isPinned: true,
        payload: {
          mediaId,
          caption,
          source,
        },
      });
      await addCard(card, blob);
      scrollWallToCard(pos.x, pos.y);
      notify('Photo pinned to your wall.', 'success');
    },
    [addCard, getNextPlacement, maxZIndex, notify, scrollWallToCard]
  );

  const handleSaveVoiceRecording = useCallback(
    async (
      result: VoiceRecordingResult,
      title: string,
      transcript: string
    ) => {
      const mediaId = createId('voice_media');
      const pos = getNextPlacement('voice');
      const card = createCardObject({
        type: 'voice',
        title,
        x: pos.x,
        y: pos.y,
        width: pos.width,
        height: pos.height,
        zIndex: maxZIndex + 1,
        isPinned: false,
        payload: {
          mediaId,
          durationSec: result.durationSec,
          transcript,
          mimeType: result.mimeType,
        },
      });
      await addCard(card, result.blob);
      scrollWallToCard(pos.x, pos.y);
      notify('Voice memo pinned to your wall.', 'success');
    },
    [addCard, getNextPlacement, maxZIndex, notify, scrollWallToCard]
  );

  const handleClipboardCapture = useCallback(
    (data: ClipboardCaptureData) => {
      if (data.kind === 'image' && data.imageBlob) {
        void compressImageToBlob(data.imageBlob, 1600, 0.85).then((compressed) =>
          handleSavePhotoBlob(compressed, 'Pasted Image', 'clipboard')
        );
        return;
      }
      if (data.kind === 'text' && data.rawText) {
        setActiveModal({ kind: 'paste', initialText: data.rawText });
      }
    },
    [handleSavePhotoBlob]
  );

  const { readFromClipboard } = useClipboardImport({
    enabled: activeModal === null,
    onCapture: handleClipboardCapture,
  });

  useEffect(() => {
    if (sharedData) {
      const pieces = [sharedData.title, sharedData.text, sharedData.url].filter(
        Boolean
      );
      if (pieces.length > 0) {
        setActiveModal({ kind: 'paste', initialText: pieces.join('\n\n') });
      }
      clearLaunchIntent();
      return;
    }

    if (launchAction === 'camera') {
      setActiveModal({ kind: 'camera' });
      clearLaunchIntent();
    } else if (launchAction === 'voice') {
      setActiveModal({ kind: 'voice' });
      clearLaunchIntent();
    } else if (launchAction === 'paste') {
      setActiveModal({ kind: 'paste', initialText: '' });
      clearLaunchIntent();
    }
  }, [launchAction, sharedData, clearLaunchIntent]);

  const handleQuickPasteClick = async () => {
    const res = await readFromClipboard();
    if (!res.ok && res.needsManualPaste) {
      setActiveModal({ kind: 'paste', initialText: '' });
    }
  };

  const handleCreateCard = async (draft: CreateCardDraft) => {
    if (draft.type === 'media' && draft.attachedMedia) {
      if (draft.attachedMedia.kind === 'image') {
        await handleSavePhotoBlob(
          draft.attachedMedia.blob,
          draft.noteContent || draft.title,
          'gallery'
        );
      } else {
        await handleSaveVoiceRecording(
          {
            blob: draft.attachedMedia.blob,
            durationSec: draft.attachedMedia.durationSec ?? 0,
            mimeType: draft.attachedMedia.mimeType,
          },
          draft.title,
          draft.noteContent || 'Attached audio from storage'
        );
      }
      setActiveModal(null);
      setViewMode('wall');
      return;
    }

    const pos = getNextPlacement(
      draft.type === 'media' ? 'photo' : draft.type
    );
    let card: AnyWallCard;
    let attachmentBlob: Blob | undefined;

    if (draft.type === 'note') {
      const attachmentMediaId = draft.attachedMedia
        ? createId('att')
        : undefined;
      attachmentBlob = draft.attachedMedia?.blob;
      const dims =
        attachmentBlob && draft.attachedMedia?.kind === 'image'
          ? await getImageDimensions(attachmentBlob)
          : null;
      const adaptedHeight = dims
        ? computeAdaptiveImageCardHeight(
            pos.width,
            dims.width,
            dims.height,
            draft.noteContent ? 175 : 120,
            pos.height,
            pos.isMobile ? 420 : 560
          )
        : pos.height;
      card = createCardObject({
        type: 'note',
        title: draft.title,
        x: pos.x,
        y: pos.y,
        width: pos.width,
        height: adaptedHeight,
        zIndex: maxZIndex + 1,
        color: draft.color,
        isPinned: draft.isPinned,
        payload: {
          content: draft.noteContent ?? '',
          tag: draft.noteTag,
          attachmentMediaId,
          attachmentMimeType: draft.attachedMedia?.mimeType,
          attachmentName: draft.attachedMedia?.fileName,
        },
      });
    } else if (draft.type === 'checklist') {
      card = createCardObject({
        type: 'checklist',
        title: draft.title,
        x: pos.x,
        y: pos.y,
        width: pos.width,
        height: pos.height,
        zIndex: maxZIndex + 1,
        color: draft.color,
        isPinned: draft.isPinned,
        payload: {
          items: (draft.checklistLines ?? []).map((text) => ({
            id: createId('chk'),
            text,
            done: false,
          })),
        },
      });
    } else if (draft.type === 'streak') {
      card = createCardObject({
        type: 'streak',
        title: draft.title,
        x: pos.x,
        y: pos.y,
        width: pos.width,
        height: pos.height,
        zIndex: maxZIndex + 1,
        color: draft.color,
        isPinned: draft.isPinned,
        payload: {
          habitName: draft.habitName ?? draft.title,
          emoji: draft.habitEmoji ?? '🔥',
          history: {},
        },
      });
    } else {
      const attachmentMediaId = draft.attachedMedia
        ? createId('att')
        : undefined;
      attachmentBlob = draft.attachedMedia?.blob;
      const dims =
        attachmentBlob && draft.attachedMedia?.kind === 'image'
          ? await getImageDimensions(attachmentBlob)
          : null;
      const adaptedHeight = dims
        ? computeAdaptiveImageCardHeight(
            pos.width,
            dims.width,
            dims.height,
            230,
            pos.height,
            pos.isMobile ? 440 : 580
          )
        : pos.height;
      card = createCardObject({
        type: 'research',
        title: draft.title,
        x: pos.x,
        y: pos.y,
        width: pos.width,
        height: adaptedHeight,
        zIndex: maxZIndex + 1,
        color: draft.color,
        isPinned: draft.isPinned,
        payload: {
          source: draft.researchSource ?? 'Gemini',
          body: draft.researchBody ?? '',
          highlights: [],
          sourceUrl: draft.researchUrl,
          attachmentMediaId,
          attachmentMimeType: draft.attachedMedia?.mimeType,
          attachmentName: draft.attachedMedia?.fileName,
        },
      });
    }

    await addCard(card, attachmentBlob);
    setActiveModal(null);
    setViewMode('wall');
    scrollWallToCard(pos.x, pos.y);
    notify('Card pinned to your wall.', 'success');
  };

  const handleImportFiles = async (fileList: FileList) => {
    const files = Array.from(fileList);
    for (const file of files) {
      if (file.type.startsWith('image/')) {
        try {
          const compressed = await compressImageToBlob(file, 1600, 0.85);
          await handleSavePhotoBlob(
            compressed,
            file.name.replace(/\.[^.]+$/, ''),
            'gallery'
          );
        } catch {
          notify(`Could not import image ${file.name}.`, 'error');
        }
      } else if (file.type.startsWith('audio/')) {
        const tempUrl = URL.createObjectURL(file);
        const durationSec = await new Promise<number>((resolve) => {
          const audio = new Audio(tempUrl);
          audio.onloadedmetadata = () => {
            resolve(
              Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0
            );
          };
          audio.onerror = () => resolve(0);
        });
        URL.revokeObjectURL(tempUrl);

        await handleSaveVoiceRecording(
          {
            blob: file,
            durationSec,
            mimeType: file.type,
          },
          file.name.replace(/\.[^.]+$/, ''),
          'Imported audio file'
        );
      } else if (
        file.type.startsWith('text/') ||
        file.name.endsWith('.md') ||
        file.name.endsWith('.txt')
      ) {
        const text = await file.text();
        setActiveModal({ kind: 'paste', initialText: text });
      }
    }
  };

  const handleTogglePin = async (id: string) => {
    const target = cards.find((c) => c.id === id);
    if (!target) return;
    if (target.isLockedView) {
      setActiveModal({ kind: 'settings' });
      return;
    }
    await updateCard(id, { isPinned: !target.isPinned });
    notify(
      target.isPinned ? 'Unpinned from Home Widgets.' : 'Pinned to Home Widgets.',
      'info'
    );
  };

  const handleTogglePositionLock = async (id: string) => {
    const target = cards.find((c) => c.id === id);
    if (!target) return;
    await updateCard(id, { isPositionLocked: !target.isPositionLocked });
  };

  const handleToggleEncrypt = async (id: string) => {
    if (!isVaultConfigured || !isVaultUnlocked) {
      setActiveModal({ kind: 'settings' });
      notify(
        isVaultConfigured
          ? 'Unlock your Privacy Vault in Settings to encrypt or decrypt cards.'
          : 'Set up your Privacy Vault in Settings to encrypt private cards.',
        'info'
      );
      return;
    }
    const ok = await toggleCardEncryption(id);
    if (ok) {
      const card = cards.find((c) => c.id === id);
      notify(
        card?.isEncrypted
          ? 'Card decrypted locally.'
          : 'Card encrypted with AES-256.',
        'success'
      );
    }
  };

  const handleApplyStarterPack = async (interests: InterestCategory[]) => {
    await updateInterests(interests);
    const starter = buildStarterPackCards(interests, getWallViewportWidth());
    await addManyCards(starter);
    setZoom(1);
    notify('Starter wall created!', 'success');
  };

  const handleTidyWall = useCallback(() => {
    void arrangeWall(getWallViewportWidth()).then(() => {
      setZoom(1);
      notify('Wall arranged neatly for this screen.', 'info');
    });
  }, [arrangeWall, getWallViewportWidth, notify]);

  const handleGoHome = useCallback(() => {
    setActiveModal(null);
    setViewMode('wall');
    setFilterType('all');
    setSearchQuery('');
    setZoom(1);
    window.requestAnimationFrame(() => {
      wallScrollRef.current?.scrollTo({
        left: 0,
        top: 0,
        behavior: 'smooth',
      });
    });
  }, []);

  const handleSaveNavTabs = useCallback(
    (nextTabs: NavTabConfig[]) => {
      const normalized = saveNavTabs(nextTabs);
      setNavTabs(normalized);
      const activeTab = normalized.find((t) => t.id === filterType);
      if (activeTab && !activeTab.visible) {
        setFilterType('all');
      }
      notify('Navbar tabs updated.', 'success');
    },
    [filterType, notify]
  );

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((c) => {
      if (filterType !== 'all' && c.type !== filterType) return false;
      if (!q) return true;
      if (c.isLockedView) return 'private encrypted locked'.includes(q);
      if (c.title.toLowerCase().includes(q)) return true;

      switch (c.type) {
        case 'note':
          return (
            c.payload.content.toLowerCase().includes(q) ||
            (c.payload.tag?.toLowerCase().includes(q) ?? false)
          );
        case 'checklist':
          return c.payload.items.some((i) => i.text.toLowerCase().includes(q));
        case 'streak':
          return c.payload.habitName.toLowerCase().includes(q);
        case 'photo':
          return c.payload.caption.toLowerCase().includes(q);
        case 'voice':
          return c.payload.transcript.toLowerCase().includes(q);
        case 'research':
          return (
            c.payload.body.toLowerCase().includes(q) ||
            c.payload.source.toLowerCase().includes(q)
          );
      }
    });
  }, [cards, filterType, searchQuery]);

  const detailCard =
    activeModal?.kind === 'detail'
      ? cards.find((c) => c.id === activeModal.cardId) ?? null
      : null;

  const encryptedCount = useMemo(
    () => cards.filter((c) => c.isEncrypted).length,
    [cards]
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-ui-bg text-ui-text">
      <TopBar
        user={user}
        syncState={syncState}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filterType={filterType}
        onFilterTypeChange={setFilterType}
        navTabs={navTabs}
        onGoHome={handleGoHome}
        onOpenCustomizeNav={() => setActiveModal({ kind: 'customize-nav' })}
        onOpenAccount={() => setActiveModal({ kind: 'account' })}
        onOpenSettings={() => setActiveModal({ kind: 'settings' })}
      />

      {viewMode === 'wall' ? (
        <WallCanvas
          cards={filteredCards}
          totalCardsCount={cards.length}
          isLoading={isLoading}
          snapToGrid={snapToGrid}
          zoom={zoom}
          onZoomChange={setZoom}
          wallTheme={wallTheme}
          user={user}
          onboardingDismissed={Boolean(vaultSettings.onboardingDismissed)}
          selectedInterests={vaultSettings.selectedInterests}
          scrollContainerRef={wallScrollRef}
          onMoveCard={(id, x, y) => void moveCard(id, x, y)}
          onApplyCardPositions={(positions) => void applyCardPositions(positions)}
          onResizeCard={(id, w, h) => void resizeCard(id, w, h)}
          onFocusCard={(id) => void bringToFront(id)}
          onTogglePin={(id) => void handleTogglePin(id)}
          onTogglePositionLock={(id) => void handleTogglePositionLock(id)}
          onToggleEncrypt={(id) => void handleToggleEncrypt(id)}
          onDeleteCard={(id) => {
            void deleteCard(id);
            notify('Card removed.', 'info');
          }}
          onUpdatePayload={(id, payload) =>
            void updateCard(id, (prev) => ({ ...prev, payload }) as AnyWallCard)
          }
          onOpenDetail={(card) =>
            setActiveModal({ kind: 'detail', cardId: card.id })
          }
          onRequestUnlock={() => setActiveModal({ kind: 'settings' })}
          loadMedia={loadCardMedia}
          onApplyStarterPack={(interests) =>
            handleApplyStarterPack(interests)
          }
          onStartBlankWall={() => void dismissOnboarding()}
          onOpenCreate={() => setActiveModal({ kind: 'create' })}
          onOpenAccount={() => setActiveModal({ kind: 'account' })}
          onDropFiles={(files) => void handleImportFiles(files)}
        />
      ) : (
        <HomeWidgetsPreview
          cards={filteredCards}
          wallTheme={wallTheme}
          onTogglePin={(id) => void handleTogglePin(id)}
          onUpdatePayload={(id, payload) =>
            void updateCard(id, (prev) => ({ ...prev, payload }) as AnyWallCard)
          }
          onOpenDetail={(card) =>
            setActiveModal({ kind: 'detail', cardId: card.id })
          }
          onRequestUnlock={() => setActiveModal({ kind: 'settings' })}
          loadMedia={loadCardMedia}
          onSwitchToWall={() => setViewMode('wall')}
        />
      )}

      <BottomCaptureDock
        wallTheme={wallTheme}
        onOpenCreate={() => setActiveModal({ kind: 'create' })}
        onOpenCamera={() => setActiveModal({ kind: 'camera' })}
        onOpenMicrophone={() => setActiveModal({ kind: 'voice' })}
        onQuickPaste={() => void handleQuickPasteClick()}
        onImportFiles={(files) => void handleImportFiles(files)}
      />

      <ToastStack toasts={toasts} />

      <AnimatePresence>
        {activeModal?.kind === 'create' && (
          <CreateCardSheet
            onClose={() => setActiveModal(null)}
            onCreate={(draft) => void handleCreateCard(draft)}
            onSwitchToCamera={() => setActiveModal({ kind: 'camera' })}
            onSwitchToVoice={() => setActiveModal({ kind: 'voice' })}
          />
        )}

        {activeModal?.kind === 'camera' && (
          <CameraCaptureModal
            onClose={() => setActiveModal(null)}
            onCaptureBlob={async (blob, caption, source) => {
              await handleSavePhotoBlob(blob, caption, source);
            }}
          />
        )}

        {activeModal?.kind === 'voice' && (
          <VoiceRecorderSheet
            onClose={() => setActiveModal(null)}
            onSaveRecording={handleSaveVoiceRecording}
          />
        )}

        {activeModal?.kind === 'paste' && (
          <PasteImportModal
            initialText={activeModal.initialText}
            onClose={() => setActiveModal(null)}
            onImport={async (opts) => {
              const pos = getNextPlacement(opts.type);
              let card: AnyWallCard;
              if (opts.type === 'checklist') {
                card = createCardObject({
                  type: 'checklist',
                  title: opts.title,
                  x: pos.x,
                  y: pos.y,
                  width: pos.width,
                  height: pos.height,
                  zIndex: maxZIndex + 1,
                  isPinned: opts.isPinned,
                  payload: {
                    items: opts.checklistLines.map((text) => ({
                      id: createId('chk'),
                      text,
                      done: false,
                    })),
                  },
                });
              } else if (opts.type === 'note') {
                card = createCardObject({
                  type: 'note',
                  title: opts.title,
                  x: pos.x,
                  y: pos.y,
                  width: pos.width,
                  height: pos.height,
                  zIndex: maxZIndex + 1,
                  isPinned: opts.isPinned,
                  payload: {
                    content: opts.body,
                  },
                });
              } else {
                card = createCardObject({
                  type: 'research',
                  title: opts.title,
                  x: pos.x,
                  y: pos.y,
                  width: pos.width,
                  height: pos.height,
                  zIndex: maxZIndex + 1,
                  isPinned: opts.isPinned,
                  payload: {
                    source: opts.source,
                    body: opts.body,
                    highlights: opts.highlights,
                    sourceUrl: opts.sourceUrl,
                  },
                });
              }
              await addCard(card);
              setActiveModal(null);
              setViewMode('wall');
              scrollWallToCard(pos.x, pos.y);
              notify('Imported & pinned to your wall.', 'success');
            }}
          />
        )}

        {activeModal?.kind === 'detail' && detailCard && (
          <CardDetailModal
            card={detailCard}
            loadMedia={loadCardMedia}
            onAttachMediaBlob={attachMediaToCard}
            onRemoveMediaBlob={removeMediaBlob}
            onSaveCard={async (id, title, payload) => {
              await updateCard(id, (prev) => ({
                ...prev,
                title,
                payload,
              }) as AnyWallCard);
              notify('Card updated.', 'success');
            }}
            onClose={() => setActiveModal(null)}
          />
        )}

        {activeModal?.kind === 'settings' && (
          <SettingsModal
            user={user}
            wallTheme={wallTheme}
            snapToGrid={snapToGrid}
            zoom={zoom}
            vaultSettings={vaultSettings}
            isVaultUnlocked={isVaultUnlocked}
            totalCards={cards.length}
            encryptedCount={encryptedCount}
            canInstallPWA={canPromptInstall}
            isInstalledPWA={isInstalled}
            onClose={() => setActiveModal(null)}
            onChangeWallTheme={changeWallTheme}
            onTidyWall={handleTidyWall}
            onToggleSnap={() => setSnapToGrid((s) => !s)}
            onZoomChange={setZoom}
            onOpenWidgetsPreview={() => setViewMode('widgets')}
            onOpenAccount={() => setActiveModal({ kind: 'account' })}
            onConfigureVault={configureVault}
            onUnlockVault={unlockVault}
            onLockVault={lockVault}
            onEncryptAll={encryptAllCards}
            onDisableVault={disableVaultAndDecryptAll}
            onToggleAutoEncrypt={setAutoEncryptNewCards}
            onToggleCloudSync={setCloudSyncEnabled}
            onExportBackup={exportLocalBackup}
            onClearAllData={clearAllLocalData}
            onInstallPWA={async () => {
              await promptInstall();
            }}
            onNotify={notify}
          />
        )}

        {activeModal?.kind === 'account' && (
          <AccountModal
            user={user}
            wallTheme={wallTheme}
            isSupabaseConfigured={isSupabaseConfigured}
            syncState={syncState}
            totalCards={cards.length}
            onClose={() => setActiveModal(null)}
            onChangeWallTheme={changeWallTheme}
            onOpenSettings={() => setActiveModal({ kind: 'settings' })}
            onOpenCustomizeNav={() => setActiveModal({ kind: 'customize-nav' })}
            onOpenWidgetsPreview={() => setViewMode('widgets')}
            onTidyWall={handleTidyWall}
            onSignInWithGoogle={signInWithGoogle}
            onSignInWithEmail={signInWithEmail}
            onSignUpWithEmail={signUpWithEmail}
            onSignOut={signOut}
            onSyncNow={syncNow}
            onNotify={notify}
          />
        )}
        {activeModal?.kind === 'customize-nav' && (
          <CustomizeNavModal
            tabs={navTabs}
            onSave={handleSaveNavTabs}
            onClose={() => setActiveModal(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
