import React from 'react';
import { Tabs, theme } from 'antd';
import { useTranslation } from 'react-i18next';
import type { DowntimeMachineInfo } from '@/types/Downtime';
import type { DowntimeDetailTab, MachineDowntimeDetail } from '../useMachineDowntimeDetail';
import { IncidentHistoryTable } from './IncidentHistoryTable';
import { MachineHeroHeader } from './MachineHeroHeader';
import { StatusLogTable } from './StatusLogTable';

interface MachineDetailPaneProps {
    detail: MachineDowntimeDetail;
    machineInfo: DowntimeMachineInfo | null;
    workshopName: string;
    isXs: boolean;
    isMobile: boolean;
}

export const MachineDetailPane: React.FC<MachineDetailPaneProps> = ({
    detail,
    machineInfo,
    workshopName,
    isXs,
    isMobile,
}) => {
    const { t } = useTranslation();
    const { token } = theme.useToken();

    return (
        <>
            {machineInfo && (
                <MachineHeroHeader
                    machineInfo={machineInfo}
                    workshopName={workshopName}
                    isXs={isXs}
                    isMobile={isMobile}
                />
            )}
            <div
                style={{
                    flex: 1,
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    border: `1px solid ${token.colorBorderSecondary}`,
                    borderRadius: token.borderRadiusLG,
                    overflow: 'hidden',
                    background: token.colorBgContainer,
                }}
            >
                <Tabs
                    size="small"
                    activeKey={detail.activeTab}
                    onChange={(key) => detail.setActiveTab(key as DowntimeDetailTab)}
                    tabBarStyle={{ margin: 0, padding: '0 16px' }}
                    style={{ flexShrink: 0 }}
                    items={[
                        { key: 'statusLogs', label: t('productionOverview.statusLog.tab') },
                        {
                            key: 'incidents',
                            label: t('productionOverview.downtimeModal.incidentsTab'),
                        },
                    ]}
                />
                <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
                    {detail.activeTab === 'statusLogs' ? (
                        <StatusLogTable {...detail.logs} />
                    ) : (
                        <IncidentHistoryTable {...detail.incidents} isMobile={isMobile} />
                    )}
                </div>
            </div>
        </>
    );
};
