'use client';

import { Flex, Typography, Skeleton, Grid, Button, Tooltip, theme } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { ReactNode } from 'react';

const { Title } = Typography;
const { useBreakpoint } = Grid;

interface PageHeaderProps {
    title: ReactNode;
    icon?: ReactNode;
    onBack?: () => void;
    backTooltip?: string;
    backLabel?: ReactNode;
    loading?: boolean;
    rightContent?: ReactNode;
    rightContentMobile?: ReactNode;
    className?: string;
}

export default function PageHeader({
    title,
    icon,
    onBack,
    backTooltip,
    backLabel,
    loading = false,
    rightContent,
    rightContentMobile,
    className,
}: PageHeaderProps) {
    const screens = useBreakpoint();
    const isMobile = !screens.md;
    const isTablet = screens.md && !screens.lg;
    const { token } = theme.useToken();

    const barStyle: React.CSSProperties = {
        background: token.colorBgContainer,
        border: `1px solid ${token.colorBorderSecondary}`,
        borderRadius: token.borderRadiusLG + 2,
        boxShadow: token.boxShadowTertiary,
        padding: isMobile ? '10px 12px' : isTablet ? '10px 14px' : '10px 16px',
        marginBottom: isMobile ? 12 : 20,
    };

    if (loading) {
        return (
            <div style={barStyle} className={className}>
                <Flex
                    justify="space-between"
                    align="center"
                    wrap="wrap"
                    gap={isMobile ? 8 : 12}
                    style={{ minHeight: 36 }}
                >
                    <Flex align="center" gap={isMobile ? 8 : 10}>
                        {!isMobile && <Skeleton.Avatar active size={22} shape="square" />}
                        <Skeleton.Input
                            active
                            size="small"
                            style={{ width: isMobile ? 130 : isTablet ? 150 : 180 }}
                        />
                    </Flex>
                    <Flex align="center" gap={isMobile ? 6 : 10}>
                        {isMobile ? (
                            <Skeleton.Avatar active size={28} shape="circle" />
                        ) : (
                            <>
                                <Skeleton.Input
                                    active
                                    size="small"
                                    style={{ width: isTablet ? 140 : 220 }}
                                />
                                <Skeleton.Button active size="small" style={{ width: 96 }} />
                            </>
                        )}
                    </Flex>
                </Flex>
            </div>
        );
    }

    const hasRight = !!(rightContent || rightContentMobile);
    const rightSlot = isMobile ? rightContentMobile || rightContent : rightContent;

    return (
        <div style={barStyle} className={className}>
            <Flex
                align="center"
                wrap="wrap"
                gap={isMobile ? 10 : isTablet ? 10 : 12}
                style={{ minHeight: 36 }}
            >
                {/* Left cluster - back button + icon + title */}
                <Flex
                    align="center"
                    gap={isMobile ? 8 : 10}
                    style={{ flexShrink: 0, minWidth: 0, maxWidth: '100%' }}
                >
                    {onBack && (
                        <Tooltip title={backTooltip}>
                            <Button
                                type="default"
                                icon={<ArrowLeftOutlined style={{ fontSize: 15 }} />}
                                onClick={onBack}
                                style={{
                                    height: isMobile ? 32 : 36,
                                    padding: backLabel ? '0 12px' : '0 10px',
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
                                fontSize: isMobile ? 17 : isTablet ? 18 : 19,
                                color: token.colorPrimary,
                                display: 'flex',
                                lineHeight: 1,
                                flexShrink: 0,
                            }}
                        >
                            {icon}
                        </span>
                    )}
                    <Title
                        level={4}
                        style={{
                            margin: 0,
                            minWidth: 0,
                            fontSize: isMobile ? 16 : isTablet ? 17 : 18,
                            fontWeight: 600,
                            lineHeight: 1.3,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: isMobile ? 'normal' : 'nowrap',
                            display: isMobile ? '-webkit-box' : 'block',
                            WebkitLineClamp: isMobile ? 2 : undefined,
                            WebkitBoxOrient: isMobile ? 'vertical' : undefined,
                        }}
                    >
                        {title}
                    </Title>
                </Flex>

                {/* Divider between title and controls, desktop/tablet only */}
                {hasRight && !isMobile && (
                    <span
                        style={{
                            width: 1,
                            height: 22,
                            background: token.colorBorderSecondary,
                            flexShrink: 0,
                        }}
                    />
                )}

                {/* Right cluster - flows and wraps as one command row */}
                {hasRight && (
                    <Flex
                        align="center"
                        gap={isMobile ? 8 : 10}
                        wrap="wrap"
                        style={{
                            // Shrink-wrap on desktop so a full-width child still sits on the right
                            flex: isMobile ? '1 1 auto' : '0 1 auto',
                            marginLeft: isMobile ? undefined : 'auto',
                            minWidth: 0,
                            justifyContent: isMobile ? 'flex-start' : 'flex-end',
                        }}
                    >
                        {rightSlot}
                    </Flex>
                )}
            </Flex>
        </div>
    );
}
