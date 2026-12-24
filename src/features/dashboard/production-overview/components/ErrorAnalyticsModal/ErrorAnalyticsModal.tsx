'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Modal, theme, Skeleton, Grid, Empty, Button, Tag, Segmented, ConfigProvider } from 'antd';
import { ArrowLeftOutlined, UnorderedListOutlined, FileTextOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useApiErrorHandler } from '@/hooks/useApiErrorHandler';
import { DowntimeService } from '@/services/DowntimeService';
import { SpaceService } from '@/services/SpaceService';
import { DowntimeMachineRollupItem, DowntimePeriod } from '@/types/Downtime';
import { SpacePickingWithChildren, SpaceWithChildrenResponse } from '@/types/Space';
import { useAppSelector } from '@/stores/hook';
import { IFactoryOverviewStoreState } from '@/stores/FactoryOverviewStore';
import { collectAllMachines } from '@/utils/spaceStatsUtils';
import { MachineListSidebar, MachineDetailPane, ModalHeader } from './_components';
import { getErrorStatus } from '@/utils/apiError';
import { formatSecondsToDuration } from './errorAnalyticsUtils';
import { useMachineDowntimeDetail } from './useMachineDowntimeDetail';

export interface ErrorAnalyticsModalProps {
    isOpen: boolean;
    onClose: () => void;
    spaceId: number | null;
    spaces?: SpacePickingWithChildren[];
    /** Đúng bộ lọc thẻ đang dùng, kể cả ca. */
    period: DowntimePeriod | null;
    periodLabel: string;
    /** Có giá trị khi mở từ thẻ một máy: chỉ hiện chi tiết máy này, không có danh sách. */
    machineId?: string | null;
}

export const ErrorAnalyticsModal: React.FC<ErrorAnalyticsModalProps> = React.memo(
    ({ isOpen, onClose, spaceId, spaces: propSpaces, period, periodLabel, machineId = null }) => {
        const { t } = useTranslation();
        const { handleError } = useApiErrorHandler();
        const { token } = theme.useToken();
        const screens = Grid.useBreakpoint();
        const isMobile = screens.md === false;
        const isXs = screens.xs === true;
        const isSingleMachineMode = Boolean(machineId);

        // --- Left Column (Machines List) States ---
        const [loadingMachines, setLoadingMachines] = useState(false);
        const [machinesList, setMachinesList] = useState<DowntimeMachineRollupItem[]>([]);
        const [totalAffectedCount, setTotalAffectedCount] = useState(0);
        const [plantTotalDowntimeSeconds, setPlantTotalDowntimeSeconds] = useState(0);
        const [selectedMachine, setSelectedMachine] = useState<DowntimeMachineRollupItem | null>(
            null
        );
        const [searchText, setSearchText] = useState('');
        const [debouncedSearch, setDebouncedSearch] = useState('');
        const [selectedWorkshopId, setSelectedWorkshopId] = useState<number | 'all' | null>('all');
        const [sortByError, setSortByError] = useState(true);

        const detail = useMachineDowntimeDetail({
            isOpen,
            machineId: machineId ?? selectedMachine?.machineId ?? null,
            period,
        });
        const machineInfo = detail.machineInfo ?? (isSingleMachineMode ? null : selectedMachine);
        const [mobileActiveView, setMobileActiveView] = useState<'list' | 'detail'>('list');

        // Space / Redux data for workshop tree mapping
        const reduxState = useAppSelector((state) => state.factoryOverview) as
            IFactoryOverviewStoreState | undefined;

        const effectiveSpaces = useMemo(() => {
            if (propSpaces && propSpaces.length > 0) return propSpaces;
            return reduxState?.spaces || [];
        }, [propSpaces, reduxState?.spaces]);

        const currentSpace = useMemo(() => {
            if (!spaceId) return null;
            return effectiveSpaces.find((s) => s.spaceId === spaceId) || null;
        }, [effectiveSpaces, spaceId]);

        const spaceData = useMemo(() => {
            return reduxState?.spaceData || null;
        }, [reduxState]);

        const [fetchedWorkshops, setFetchedWorkshops] = useState<
            Array<{ spaceId: number; spaceName: string; spaceCode?: string }>
        >([]);
        const [fetchedSpaceName, setFetchedSpaceName] = useState<string>('');

        // Fetch children (level 2 spaces) if not present in currentSpace
        useEffect(() => {
            if (!isOpen || !spaceId || isSingleMachineMode) return;

            // If currentSpace in Redux/props already has children, use them directly
            if (currentSpace?.children && currentSpace.children.length > 0) {
                setFetchedWorkshops(currentSpace.children);
                return;
            }

            let isMounted = true;
            const fetchChildrenSpaces = async () => {
                try {
                    const level1WithChildren = await SpaceService.getSpacesByLevelWithChildren(1);
                    if (!isMounted) return;
                    const target = level1WithChildren.find((s) => s.spaceId === spaceId);
                    if (target) {
                        if (target.spaceName) {
                            setFetchedSpaceName(target.spaceName);
                        }
                        if (target.children && target.children.length > 0) {
                            setFetchedWorkshops(target.children);
                            return;
                        }
                    }

                    // Secondary fallback: full space tree
                    const tree = await SpaceService.getAllSpacesTree();
                    if (!isMounted) return;
                    const findNode = (
                        nodes: SpaceWithChildrenResponse[]
                    ): SpaceWithChildrenResponse | null => {
                        for (const node of nodes) {
                            if (node.spaceId === spaceId) return node;
                            if (node.children) {
                                const found = findNode(node.children);
                                if (found) return found;
                            }
                        }
                        return null;
                    };
                    const treeTarget = findNode(tree);
                    if (treeTarget) {
                        if (treeTarget.spaceName) {
                            setFetchedSpaceName(treeTarget.spaceName);
                        }
                        if (treeTarget.children && treeTarget.children.length > 0) {
                            setFetchedWorkshops(treeTarget.children);
                        }
                    }
                } catch (err) {
                    console.error(
                        '[ErrorAnalyticsModal] Error fetching child spaces for spaceId:',
                        spaceId,
                        err
                    );
                }
            };

            fetchChildrenSpaces();

            return () => {
                isMounted = false;
            };
        }, [isOpen, spaceId, currentSpace, isSingleMachineMode]);

        const workshopsList = useMemo(() => {
            if (currentSpace?.children && currentSpace.children.length > 0) {
                return currentSpace.children;
            }
            if (fetchedWorkshops.length > 0) {
                return fetchedWorkshops;
            }
            if (spaceData?.children && spaceData.children.length > 0) {
                return spaceData.children;
            }
            return [];
        }, [currentSpace?.children, fetchedWorkshops, spaceData?.children]);

        const workshopOptions = useMemo(() => {
            const allLabel =
                t('productionOverview.downtimeModal.allWorkshops') ||
                t('common.all') ||
                'Tất cả phân xưởng';
            if (workshopsList.length > 0) {
                return [
                    { label: allLabel, value: 'all' as const },
                    ...workshopsList.map((child) => ({
                        label: child.spaceName,
                        value: child.spaceId,
                    })),
                ];
            }
            return [{ label: allLabel, value: 'all' as const }];
        }, [workshopsList, t]);

        const activeSelectedWorkshop = useMemo(() => {
            if (selectedWorkshopId === 'all' || selectedWorkshopId === null) return null;
            return workshopsList.find((w) => w.spaceId === selectedWorkshopId) || null;
        }, [selectedWorkshopId, workshopsList]);

        const machineWorkshopMap = useMemo(() => {
            const map = new Map<string, { id: number; name: string }>();
            if (spaceData?.children && spaceData.children.length > 0) {
                spaceData.children.forEach((workshop) => {
                    if (workshop.machineChildren) {
                        const machines = collectAllMachines(workshop);
                        machines.forEach((m) =>
                            map.set(m.machineId, { id: workshop.spaceId, name: workshop.spaceName })
                        );
                    }
                });
            }
            if (workshopsList.length > 0 && machinesList.length > 0) {
                machinesList.forEach((m) => {
                    if (!map.has(m.machineId) && m.location) {
                        const matchedWs = workshopsList.find(
                            (ws) =>
                                m.location.includes(ws.spaceName) ||
                                (Boolean(ws.spaceCode) && m.location.includes(ws.spaceCode!))
                        );
                        if (matchedWs) {
                            map.set(m.machineId, {
                                id: matchedWs.spaceId,
                                name: matchedWs.spaceName,
                            });
                        }
                    }
                });
            }
            return map;
        }, [spaceData, workshopsList, machinesList]);

        // Debounce search text input
        useEffect(() => {
            const timer = setTimeout(() => {
                setDebouncedSearch(searchText);
            }, 300);
            return () => clearTimeout(timer);
        }, [searchText]);

        // Fetch Machines List (Left Column)
        useEffect(() => {
            if (!isOpen || isSingleMachineMode || !period) return;

            let isMounted = true;

            const fetchMachines = async () => {
                setLoadingMachines(true);
                try {
                    const querySpaceId =
                        selectedWorkshopId !== 'all' && selectedWorkshopId !== null
                            ? selectedWorkshopId
                            : (spaceId ?? undefined);

                    const res = await DowntimeService.getMachines({
                        period,
                        spaceId: querySpaceId,
                        keyword: debouncedSearch,
                        page: 0,
                        size: 100,
                    });

                    if (!isMounted) return;

                    const items = res?.page?.content || [];
                    const totalAffected = res?.totalAffectedMachines ?? items.length;

                    setMachinesList(items);
                    setTotalAffectedCount(totalAffected);
                    setPlantTotalDowntimeSeconds(res?.totalDowntimeSeconds ?? 0);

                    // Auto-select first machine or keep existing selection
                    setSelectedMachine((prev) => {
                        if (items.length === 0) return null;
                        if (prev && items.some((item) => item.machineId === prev.machineId)) {
                            return prev;
                        }
                        return items[0];
                    });
                } catch (error: unknown) {
                    if (!isMounted) return;
                    console.error('Error fetching downtime machine list:', error);
                    if (getErrorStatus(error) !== 403) {
                        handleError(error, {
                            fallbackKey: 'productionOverview.downtimeModal.loadError',
                            showServerMessageStatuses: [400, 404],
                        });
                    }
                    setMachinesList([]);
                } finally {
                    if (isMounted) {
                        setLoadingMachines(false);
                    }
                }
            };

            fetchMachines();

            return () => {
                isMounted = false;
            };
        }, [
            isOpen,
            spaceId,
            period,
            debouncedSearch,
            selectedWorkshopId,
            isSingleMachineMode,
            handleError,
        ]);

        // Client-side sort toggle for machines list
        const displayedMachines = useMemo(() => {
            if (sortByError) {
                return [...machinesList].sort(
                    (a, b) => b.totalDowntimeSeconds - a.totalDowntimeSeconds
                );
            }
            return [...machinesList].sort((a, b) => a.machineName.localeCompare(b.machineName));
        }, [machinesList, sortByError]);

        // Reset state upon modal open/close
        useEffect(() => {
            if (!isOpen) {
                setSelectedMachine(null);
                setSearchText('');
                setDebouncedSearch('');
                setSelectedWorkshopId('all');
                setMobileActiveView('list');
                setPlantTotalDowntimeSeconds(0);
                return;
            }

            if (isSingleMachineMode) {
                setMobileActiveView('detail');
            }
        }, [isOpen, isSingleMachineMode]);

        // Reset workshop filter when spaceId changes
        useEffect(() => {
            setSelectedWorkshopId('all');
            setSelectedMachine(null);
        }, [spaceId]);

        // Machine selection handler
        const handleSelectMachine = useCallback(
            (machine: DowntimeMachineRollupItem) => {
                setSelectedMachine(machine);
                if (isMobile) {
                    setMobileActiveView('detail');
                }
            },
            [isMobile]
        );

        const handleToggleSort = useCallback(() => {
            setSortByError((prev) => !prev);
        }, []);

        const handleSearchTextChange = useCallback((text: string) => {
            setSearchText(text);
        }, []);

        const handleWorkshopChange = useCallback((wsId: number | 'all') => {
            setSelectedWorkshopId(wsId);
        }, []);

        const resolvedSpaceName = useMemo(() => {
            return currentSpace?.spaceName || fetchedSpaceName || spaceData?.spaceName || '';
        }, [currentSpace?.spaceName, fetchedSpaceName, spaceData?.spaceName]);

        const selectedWorkshopName = useMemo(() => {
            if (activeSelectedWorkshop) {
                return activeSelectedWorkshop.spaceName;
            }
            if (!machineInfo) return '';
            const ws = machineWorkshopMap.get(machineInfo.machineId);
            if (ws?.name) return ws.name;
            if (machineInfo.location) {
                return machineInfo.location.split('-')[1]?.trim() || machineInfo.location;
            }
            return '';
        }, [activeSelectedWorkshop, machineInfo, machineWorkshopMap]);

        const detailPane =
            isSingleMachineMode || selectedMachine ? (
                <MachineDetailPane
                    detail={detail}
                    machineInfo={machineInfo}
                    workshopName={selectedWorkshopName}
                    isXs={isXs}
                    isMobile={isMobile}
                />
            ) : (
                <div
                    style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: '100%',
                    }}
                >
                    <Empty
                        description={t('productionOverview.downtimeModal.selectMachinePrompt')}
                    />
                </div>
            );

        return (
            <Modal
                title={
                    <ModalHeader
                        isSingleMachineMode={isSingleMachineMode}
                        machineName={machineInfo?.machineName}
                        machineId={machineInfo?.machineCode ?? undefined}
                        formattedTotalDowntime={
                            machineInfo
                                ? formatSecondsToDuration(machineInfo.totalDowntimeSeconds)
                                : undefined
                        }
                        plantTotalDowntime={
                            plantTotalDowntimeSeconds > 0
                                ? formatSecondsToDuration(plantTotalDowntimeSeconds)
                                : undefined
                        }
                        spaceName={resolvedSpaceName}
                        workshopName={selectedWorkshopName}
                        periodLabel={periodLabel}
                        totalMachinesCount={totalAffectedCount || displayedMachines.length}
                        isMobile={isMobile}
                    />
                }
                open={isOpen}
                onCancel={onClose}
                footer={null}
                width={isSingleMachineMode ? (isMobile ? '95%' : 1080) : '95%'}
                centered
                style={{
                    maxWidth: isSingleMachineMode ? 1080 : 1440,
                    top: isMobile ? 12 : 20,
                    paddingBottom: 0,
                }}
                styles={{
                    body: {
                        height: isMobile ? 'calc(90vh - 70px)' : 'calc(88vh - 90px)',
                        minHeight: isMobile ? 480 : 640,
                        overflow: 'hidden',
                        padding: isMobile ? '10px 12px 14px' : '10px 20px 16px',
                        display: 'flex',
                        flexDirection: 'column',
                    },
                }}
                destroyOnHidden
            >
                {!isSingleMachineMode && loadingMachines && machinesList.length === 0 ? (
                    <div
                        style={{
                            height: '100%',
                            display: isMobile ? 'flex' : 'grid',
                            flexDirection: isMobile ? 'column' : 'row',
                            gridTemplateColumns: isMobile ? undefined : '36% 64%',
                            gap: 20,
                            paddingTop: 16,
                            flex: 1,
                            minHeight: 0,
                        }}
                    >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            <Skeleton.Input active block size="large" style={{ height: 38 }} />
                            <Skeleton active paragraph={{ rows: 12 }} />
                        </div>
                        <div
                            style={{
                                paddingLeft: isMobile ? 0 : 20,
                                borderLeft: isMobile
                                    ? 'none'
                                    : `1px solid ${token.colorBorderSecondary}`,
                                borderTop: isMobile
                                    ? `1px solid ${token.colorBorderSecondary}`
                                    : 'none',
                                paddingTop: isMobile ? 20 : 0,
                            }}
                        >
                            <Skeleton active paragraph={{ rows: 14 }} />
                        </div>
                    </div>
                ) : isMobile ? (
                    /* MOBILE MASTER-DETAIL LAYOUT */
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            height: '100%',
                            minHeight: 0,
                            flex: 1,
                            overflow: 'hidden',
                        }}
                    >
                        {!isSingleMachineMode && (
                            <ConfigProvider
                                theme={{
                                    components: {
                                        Segmented: {
                                            itemSelectedBg: token.colorPrimary,
                                            itemSelectedColor: token.colorWhite,
                                            itemHoverColor: token.colorPrimary,
                                            itemActiveBg: token.colorPrimaryActive,
                                            trackBg: token.colorFillAlter,
                                            trackPadding: 3,
                                        },
                                    },
                                }}
                            >
                                <div
                                    style={{
                                        marginBottom: 10,
                                        flexShrink: 0,
                                        border: `1px solid ${token.colorBorderSecondary}`,
                                        borderRadius: token.borderRadiusLG,
                                        padding: 2,
                                        backgroundColor: token.colorFillAlter,
                                    }}
                                >
                                    <Segmented
                                        block
                                        size="middle"
                                        value={mobileActiveView}
                                        onChange={(v) =>
                                            setMobileActiveView(v as 'list' | 'detail')
                                        }
                                        options={[
                                            {
                                                value: 'list',
                                                icon: (
                                                    <UnorderedListOutlined
                                                        style={{
                                                            fontSize: 13,
                                                            color:
                                                                mobileActiveView === 'list'
                                                                    ? token.colorWhite
                                                                    : token.colorTextSecondary,
                                                        }}
                                                    />
                                                ),
                                                label: (
                                                    <span
                                                        style={{
                                                            fontSize: 13,
                                                            fontWeight:
                                                                mobileActiveView === 'list'
                                                                    ? 600
                                                                    : 400,
                                                            color:
                                                                mobileActiveView === 'list'
                                                                    ? token.colorWhite
                                                                    : token.colorText,
                                                        }}
                                                    >
                                                        {t(
                                                            'productionOverview.downtimeModal.deviceList'
                                                        )}{' '}
                                                        ({displayedMachines.length})
                                                    </span>
                                                ),
                                            },
                                            {
                                                value: 'detail',
                                                disabled: !selectedMachine,
                                                icon: (
                                                    <FileTextOutlined
                                                        style={{
                                                            fontSize: 13,
                                                            color:
                                                                mobileActiveView === 'detail'
                                                                    ? token.colorWhite
                                                                    : token.colorTextSecondary,
                                                        }}
                                                    />
                                                ),
                                                label: (
                                                    <span
                                                        style={{
                                                            fontSize: 13,
                                                            fontWeight:
                                                                mobileActiveView === 'detail'
                                                                    ? 600
                                                                    : 400,
                                                            color:
                                                                mobileActiveView === 'detail'
                                                                    ? token.colorWhite
                                                                    : token.colorText,
                                                        }}
                                                    >
                                                        {t(
                                                            'productionOverview.downtimeModal.machineDetail'
                                                        )}
                                                    </span>
                                                ),
                                            },
                                        ]}
                                    />
                                </div>
                            </ConfigProvider>
                        )}

                        {mobileActiveView === 'list' && !isSingleMachineMode ? (
                            <div
                                style={{
                                    flex: 1,
                                    minHeight: 0,
                                    height: '100%',
                                    overflow: 'hidden',
                                }}
                            >
                                <MachineListSidebar
                                    filteredSummaryData={displayedMachines}
                                    selectedMachineId={selectedMachine?.machineId || null}
                                    onSelectMachine={handleSelectMachine}
                                    searchText={searchText}
                                    onSearchTextChange={handleSearchTextChange}
                                    selectedWorkshopId={selectedWorkshopId}
                                    onWorkshopChange={handleWorkshopChange}
                                    workshopOptions={workshopOptions}
                                    sortByError={sortByError}
                                    onToggleSort={handleToggleSort}
                                    machineWorkshopMap={machineWorkshopMap}
                                    isMobile={isMobile}
                                />
                            </div>
                        ) : (
                            <div
                                style={{
                                    flex: 1,
                                    minHeight: 0,
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 10,
                                    overflow: 'hidden',
                                }}
                            >
                                {!isSingleMachineMode && (
                                    <div
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            paddingBottom: 2,
                                            flexShrink: 0,
                                        }}
                                    >
                                        <Button
                                            type="text"
                                            size="small"
                                            icon={<ArrowLeftOutlined />}
                                            onClick={() => setMobileActiveView('list')}
                                            style={{
                                                fontWeight: 500,
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                color: token.colorPrimary,
                                                borderRadius: token.borderRadiusSM,
                                                backgroundColor: token.colorPrimaryBg,
                                                padding: '4px 10px',
                                                height: 28,
                                            }}
                                        >
                                            {t('productionOverview.downtimeModal.backToList')}
                                        </Button>
                                        <Tag
                                            color="blue"
                                            bordered={false}
                                            style={{
                                                margin: 0,
                                                borderRadius: 10,
                                                fontSize: 11,
                                            }}
                                        >
                                            {displayedMachines.findIndex(
                                                (m) => m.machineId === selectedMachine?.machineId
                                            ) + 1}{' '}
                                            / {displayedMachines.length}
                                        </Tag>
                                    </div>
                                )}

                                {detailPane}
                            </div>
                        )}
                    </div>
                ) : (
                    /* DESKTOP SPLIT LAYOUT */
                    <div
                        style={{
                            display: isSingleMachineMode ? 'flex' : 'grid',
                            gridTemplateColumns: isSingleMachineMode ? undefined : '36% 64%',
                            gap: isSingleMachineMode ? 0 : 20,
                            height: '100%',
                            paddingTop: 4,
                            width: '100%',
                            flex: 1,
                            minHeight: 0,
                        }}
                    >
                        {/* LEFT PANE: Machine Directory Table (Plant-wide mode only) */}
                        {!isSingleMachineMode && (
                            <MachineListSidebar
                                filteredSummaryData={displayedMachines}
                                selectedMachineId={selectedMachine?.machineId || null}
                                onSelectMachine={handleSelectMachine}
                                searchText={searchText}
                                onSearchTextChange={handleSearchTextChange}
                                selectedWorkshopId={selectedWorkshopId}
                                onWorkshopChange={handleWorkshopChange}
                                workshopOptions={workshopOptions}
                                sortByError={sortByError}
                                onToggleSort={handleToggleSort}
                                machineWorkshopMap={machineWorkshopMap}
                                isMobile={isMobile}
                            />
                        )}

                        {/* RIGHT PANE: Selected Machine Details & Incident Table */}
                        <div
                            style={{
                                borderLeft: isSingleMachineMode
                                    ? 'none'
                                    : `1px solid ${token.colorBorderSecondary}`,
                                paddingLeft: isSingleMachineMode ? 0 : 20,
                                display: 'flex',
                                flexDirection: 'column',
                                height: '100%',
                                minHeight: 0,
                                overflow: 'hidden',
                                gap: 12,
                                width: isSingleMachineMode ? '100%' : undefined,
                                flex: isSingleMachineMode ? 1 : undefined,
                            }}
                        >
                            {detailPane}
                        </div>
                    </div>
                )}
            </Modal>
        );
    }
);

ErrorAnalyticsModal.displayName = 'ErrorAnalyticsModal';

export default ErrorAnalyticsModal;
