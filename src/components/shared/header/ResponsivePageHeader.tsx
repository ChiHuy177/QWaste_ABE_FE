'use client';

import { useState, ReactNode } from 'react';
import { Grid, Button, Tooltip, theme } from 'antd';
import {
    FilterOutlined,
    SearchOutlined,
    CloseOutlined,
    ArrowLeftOutlined,
} from '@ant-design/icons';
import { Input, Typography } from 'antd';
import PageHeader from './PageHeader';
import type { SimpleMenuItem } from './MobilePageHeader';

const { useBreakpoint } = Grid;
const { Title } = Typography;

interface MobileSearchConfig {
    text: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

interface ResponsivePageHeaderProps {
    title: ReactNode;
    icon?: ReactNode;
    onBack?: () => void;
    backTooltip?: string;
    backLabel?: ReactNode;
    loading?: boolean;
    className?: string;

    rightContent?: ReactNode;
    /** Mobile title-row actions. Ignored on mobile when `mobileMenuItems` is passed. */
    rightContentMobile?: ReactNode;

    mobileSearch?: MobileSearchConfig;
    /** Extra icon buttons for mobile header (e.g. "Add" button) */
    mobileMenuItems?: SimpleMenuItem[];
    /** When true, use PageHeader for both desktop and mobile */
    desktopOnly?: boolean;
}

export default function ResponsivePageHeader({
    title,
    icon,
    onBack,
    backTooltip,
    backLabel,
    loading = false,
    className,
    rightContent,
    rightContentMobile,
    mobileSearch,
    mobileMenuItems,
    desktopOnly = false,
}: ResponsivePageHeaderProps) {
    const screens = useBreakpoint();
    const isMobile = !screens.md;
    const [searchExpanded, setSearchExpanded] = useState(false);
    const [filterExpanded, setFilterExpanded] = useState(false);
    const { token } = theme.useToken();

    if (desktopOnly || !isMobile) {
        return (
            <PageHeader
                title={title}
                icon={icon}
                onBack={onBack}
                backTooltip={backTooltip}
                backLabel={backLabel}
                loading={loading}
                rightContent={rightContent}
                rightContentMobile={rightContentMobile}
                className={className}
            />
        );
    }

    // Mobile render — compact unified command bar
    const hasSearch = !!mobileSearch;
    const hasFilters = !!rightContent;
    const barRadius = token.borderRadiusLG + 2;

    const handleSearchToggle = () => {
        if (searchExpanded) {
            mobileSearch?.onChange('');
            setSearchExpanded(false);
        } else {
            setSearchExpanded(true);
            setFilterExpanded(false);
        }
    };

    const handleFilterToggle = () => {
        setFilterExpanded((prev) => !prev);
        if (!filterExpanded) {
            setSearchExpanded(false);
        }
    };

    const iconBtnStyle: React.CSSProperties = {
        height: 34,
        width: 34,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        borderRadius: token.borderRadius,
        color: token.colorTextSecondary,
    };

    return (
        <div
            style={{
                position: 'sticky',
                top: 0,
                zIndex: 1000,
                marginBottom: 12,
            }}
        >
            <div
                style={{
                    background: token.colorBgContainer,
                    borderRadius: barRadius,
                    border: `1px solid ${token.colorBorderSecondary}`,
                    boxShadow: token.boxShadowTertiary,
                    overflow: 'hidden',
                }}
            >
                {/* Title row */}
                <div
                    style={{
                        padding: '10px 12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                    }}
                >
                    {onBack && (
                        <Tooltip title={backTooltip}>
                            <Button
                                type="default"
                                icon={<ArrowLeftOutlined style={{ fontSize: 15 }} />}
                                onClick={onBack}
                                style={{
                                    height: 34,
                                    width: backLabel ? undefined : 34,
                                    padding: backLabel ? '0 10px' : 0,
                                    flexShrink: 0,
                                }}
                                aria-label="Back"
                            >
                                {backLabel}
                            </Button>
                        </Tooltip>
                    )}

                    {icon && (
                        <span
                            style={{
                                fontSize: 17,
                                color: token.colorPrimary,
                                display: 'flex',
                                flexShrink: 0,
                            }}
                        >
                            {icon}
                        </span>
                    )}

                    <Title
                        level={5}
                        style={{
                            margin: 0,
                            fontSize: 16,
                            fontWeight: 600,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            flex: 1,
                            minWidth: 40,
                            lineHeight: 1.4,
                        }}
                    >
                        {title}
                    </Title>

                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 2,
                            flexShrink: 0,
                            flexWrap: 'wrap',
                            justifyContent: 'flex-end',
                        }}
                    >
                        {hasSearch && (
                            <Button
                                type="text"
                                icon={
                                    searchExpanded ? (
                                        <CloseOutlined style={{ fontSize: 14 }} />
                                    ) : (
                                        <SearchOutlined style={{ fontSize: 16 }} />
                                    )
                                }
                                onClick={handleSearchToggle}
                                style={{
                                    ...iconBtnStyle,
                                    color: searchExpanded ? token.colorPrimary : undefined,
                                }}
                            />
                        )}

                        {hasFilters && (
                            <Button
                                type="text"
                                icon={
                                    filterExpanded ? (
                                        <CloseOutlined style={{ fontSize: 14 }} />
                                    ) : (
                                        <FilterOutlined style={{ fontSize: 16 }} />
                                    )
                                }
                                onClick={handleFilterToggle}
                                style={{
                                    ...iconBtnStyle,
                                    color: filterExpanded ? token.colorPrimary : undefined,
                                }}
                            />
                        )}

                        {/* Pages passing both props describe the same action twice, and only
                            mobileMenuItems is permission-filtered there, so it wins. */}
                        {!mobileMenuItems && rightContentMobile}

                        {(mobileMenuItems || []).map((item) => (
                            <Tooltip key={item.key} title={item.label}>
                                <Button
                                    type="text"
                                    icon={
                                        <span style={{ fontSize: 16, display: 'flex' }}>
                                            {item.icon}
                                        </span>
                                    }
                                    onClick={item.onClick}
                                    style={iconBtnStyle}
                                />
                            </Tooltip>
                        ))}
                    </div>
                </div>

                {/* Collapsible search row */}
                {hasSearch && (
                    <div
                        style={{
                            overflow: 'hidden',
                            maxHeight: searchExpanded ? 52 : 0,
                            opacity: searchExpanded ? 1 : 0,
                            transition:
                                'max-height 0.25s ease, opacity 0.2s ease, padding 0.25s ease',
                            padding: searchExpanded ? '0 12px 10px' : '0 12px 0',
                        }}
                    >
                        <Input
                            placeholder={mobileSearch?.placeholder}
                            value={mobileSearch?.text}
                            onChange={(e) => mobileSearch?.onChange(e.target.value)}
                            prefix={<SearchOutlined style={{ fontSize: 14, opacity: 0.45 }} />}
                            allowClear
                            style={{ borderRadius: token.borderRadius, height: 36 }}
                        />
                    </div>
                )}

                {/* Collapsible filter panel */}
                {hasFilters && (
                    <div
                        style={{
                            overflow: 'hidden',
                            maxHeight: filterExpanded ? 'min(70vh, 640px)' : 0,
                            opacity: filterExpanded ? 1 : 0,
                            transition:
                                'max-height 0.3s ease, opacity 0.2s ease, padding 0.3s ease',
                            padding: filterExpanded ? '0 12px 12px' : '0 12px 0',
                        }}
                    >
                        <style>{`
                            /* rightContent is authored per-page as a single row-oriented
                               Flex/Space/div (fixed widths, flexWrap, alignItems: center)
                               for desktop. Rather than relying on every page to also author
                               a mobile layout, force that single wrapper into a stacked,
                               full-width column here — one place fixes every consumer. */
                            .rph-filter-panel {
                                display: flex;
                                flex-direction: column;
                                gap: 8px;
                            }

                            /* Only layout wrappers are stacked: some pages pass a fragment, so
                               antd controls can be direct children and must keep their own layout. */
                            .rph-filter-panel > :is(div:not([class*='ant-']), .ant-space, .ant-flex) {
                                display: flex !important;
                                flex-direction: column !important;
                                align-items: flex-start !important;
                                width: 100% !important;
                                gap: 8px !important;
                            }

                            .rph-filter-panel > .ant-space > .ant-space-item {
                                width: 100%;
                            }

                            /* Common AntD form controls default to a fixed desktop width
                               (e.g. width: 220, width: 250) set via inline style — stretch
                               them to fill their stacked row instead of leaving them
                               narrow/off-center on mobile. */
                            .rph-filter-panel .ant-select,
                            .rph-filter-panel .ant-picker,
                            .rph-filter-panel .ant-input,
                            .rph-filter-panel .ant-input-affix-wrapper,
                            .rph-filter-panel .ant-input-number,
                            .rph-filter-panel .ant-input-number-affix-wrapper {
                                width: 100% !important;
                                min-width: 0 !important;
                            }
                        `}</style>
                        <div
                            className="rph-filter-panel"
                            style={{
                                padding: 12,
                                borderRadius: token.borderRadius,
                                background: token.colorFillTertiary,
                                border: `1px solid ${token.colorBorderSecondary}`,
                            }}
                        >
                            {rightContent}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
