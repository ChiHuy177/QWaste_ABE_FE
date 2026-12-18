'use client';

import React from 'react';
import { Card, Progress, Tag, Tooltip, Typography, theme } from 'antd';
import { FallOutlined, MinusOutlined, RiseOutlined } from '@ant-design/icons';

const { Text } = Typography;

export interface KpiTone {
    main: string;
    border: string;
    bg: string;
    text: string;
}

export type KpiStatusLevel = 'success' | 'warning' | 'error';

interface KpiCardShellProps {
    tone: KpiTone;
    onClick?: () => void;
    ariaLabel?: string;
    padding: number;
    gap: number;
    children: React.ReactNode;
}

const KpiCardShell: React.FC<KpiCardShellProps> = ({
    tone,
    onClick,
    ariaLabel,
    padding,
    gap,
    children,
}) => {
    const { token } = theme.useToken();
    const clickable = Boolean(onClick);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (!onClick) return;
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onClick();
        }
    };

    return (
        <Card
            variant="borderless"
            hoverable={clickable}
            onClick={onClick}
            onKeyDown={clickable ? handleKeyDown : undefined}
            role={clickable ? 'button' : undefined}
            tabIndex={clickable ? 0 : undefined}
            aria-label={ariaLabel}
            style={{
                height: '100%',
                borderRadius: token.borderRadiusLG,
                border: `1px solid ${tone.border}`,
                backgroundColor: tone.bg,
                cursor: clickable ? 'pointer' : 'default',
                position: 'relative',
                overflow: 'hidden',
            }}
            styles={{
                body: {
                    height: '100%',
                    padding,
                    display: 'flex',
                    flexDirection: 'column',
                    gap,
                    position: 'relative',
                },
            }}
        >
            <div
                aria-hidden
                style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    width: 72,
                    height: 72,
                    background: tone.main,
                    opacity: 0.08,
                    borderBottomLeftRadius: '100%',
                    pointerEvents: 'none',
                }}
            />
            {children}
        </Card>
    );
};

interface KpiTitleProps {
    tone: KpiTone;
    title: string;
    icon?: React.ReactNode;
    extra?: React.ReactNode;
}

const KpiTitle: React.FC<KpiTitleProps> = ({ tone, title, icon, extra }) => {
    const { token } = theme.useToken();
    return (
        <div
            style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: token.marginXS,
                position: 'relative',
            }}
        >
            <Text
                style={{
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: 0.5,
                    textTransform: 'uppercase',
                    color: tone.text,
                    lineHeight: '20px',
                }}
            >
                {title}
            </Text>
            {extra ??
                (icon && (
                    <span
                        aria-hidden
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: 28,
                            height: 28,
                            flexShrink: 0,
                            borderRadius: token.borderRadius,
                            color: tone.main,
                            backgroundColor: token.colorBgContainer,
                            border: `1px solid ${tone.border}`,
                            fontSize: 14,
                        }}
                    >
                        {icon}
                    </span>
                ))}
        </div>
    );
};

export interface KpiValuePart {
    value: string;
    unit?: string;
}

interface KpiValueProps {
    tone: KpiTone;
    parts: KpiValuePart[];
    size: number;
    muted?: boolean;
}

export const KpiValue: React.FC<KpiValueProps> = ({ tone, parts, size, muted }) => {
    const { token } = theme.useToken();
    const color = muted ? token.colorTextQuaternary : tone.main;
    return (
        <div
            style={{
                display: 'flex',
                alignItems: 'baseline',
                flexWrap: 'wrap',
                columnGap: 6,
                lineHeight: 1.1,
            }}
        >
            {parts.map((part, index) => (
                <span
                    key={index}
                    style={{ display: 'inline-flex', alignItems: 'baseline', gap: 4 }}
                >
                    <span
                        style={{
                            fontSize: size,
                            fontWeight: 800,
                            color,
                            fontVariantNumeric: 'tabular-nums',
                        }}
                    >
                        {part.value}
                    </span>
                    {part.unit && (
                        <span style={{ fontSize: 13, fontWeight: 600, color: tone.text }}>
                            {part.unit}
                        </span>
                    )}
                </span>
            ))}
        </div>
    );
};

export interface KpiSplitItem {
    key: string;
    label: string;
    value: string;
    hint?: string;
}

const KpiSplit: React.FC<{ tone: KpiTone; items: KpiSplitItem[] }> = ({ tone, items }) => {
    const { token } = theme.useToken();
    return (
        <div
            style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                columnGap: token.marginSM,
                rowGap: 2,
                fontSize: 12,
                lineHeight: '18px',
            }}
        >
            {items.map((item, index) => (
                <React.Fragment key={item.key}>
                    {index > 0 && (
                        <span aria-hidden style={{ color: token.colorBorder }}>
                            |
                        </span>
                    )}
                    <Tooltip title={item.hint}>
                        <span style={{ display: 'inline-flex', gap: 4, cursor: 'default' }}>
                            <span style={{ color: token.colorTextSecondary }}>{item.label}</span>
                            <span
                                style={{
                                    fontWeight: 700,
                                    color: tone.text,
                                    fontVariantNumeric: 'tabular-nums',
                                }}
                            >
                                {item.value}
                            </span>
                        </span>
                    </Tooltip>
                </React.Fragment>
            ))}
        </div>
    );
};

interface KpiTileProps {
    tone: KpiTone;
    title: string;
    icon: React.ReactNode;
    parts: KpiValuePart[];
    split?: KpiSplitItem[];
    muted?: boolean;
    progress?: number | null;
    footer?: React.ReactNode;
    onClick?: () => void;
    ariaLabel?: string;
}

export const KpiTile: React.FC<KpiTileProps> = ({
    tone,
    title,
    icon,
    parts,
    split,
    muted,
    progress,
    footer,
    onClick,
    ariaLabel,
}) => {
    const { token } = theme.useToken();
    return (
        <KpiCardShell tone={tone} onClick={onClick} ariaLabel={ariaLabel} padding={16} gap={10}>
            <KpiTitle tone={tone} title={title} icon={icon} />
            <div
                style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: 6,
                }}
            >
                <KpiValue tone={tone} parts={parts} size={28} muted={muted} />
                {split && split.length > 0 && <KpiSplit tone={tone} items={split} />}
            </div>
            {progress != null && (
                <Progress
                    percent={Math.max(0, Math.min(100, progress))}
                    showInfo={false}
                    strokeColor={tone.main}
                    railColor={token.colorFillSecondary}
                    size={['100%', 6]}
                    style={{ margin: 0 }}
                />
            )}
            {footer && (
                <Text style={{ fontSize: 12, color: token.colorTextSecondary, minHeight: 20 }}>
                    {footer}
                </Text>
            )}
        </KpiCardShell>
    );
};

interface KpiHeroCardProps {
    tone: KpiTone;
    title: string;
    targetLabel: string;
    value: number | null;
    emptyReason?: string;
    valueSuffix: string;
    delta: number | null;
    target: number;
    statusLabel: string;
    statusLevel: KpiStatusLevel;
}

export const KpiHeroCard: React.FC<KpiHeroCardProps> = ({
    tone,
    title,
    targetLabel,
    value,
    emptyReason,
    valueSuffix,
    delta,
    target,
    statusLabel,
    statusLevel,
}) => {
    const { token } = theme.useToken();
    const statusIcon =
        statusLevel === 'success' ? (
            <RiseOutlined />
        ) : statusLevel === 'warning' ? (
            <MinusOutlined />
        ) : (
            <FallOutlined />
        );

    return (
        <KpiCardShell tone={tone} padding={24} gap={16}>
            <KpiTitle
                tone={tone}
                title={title}
                extra={
                    delta !== null && (
                        <Tag
                            color={delta >= 0 ? 'success' : 'warning'}
                            icon={delta >= 0 ? <RiseOutlined /> : <FallOutlined />}
                            style={{
                                margin: 0,
                                fontWeight: 600,
                                borderRadius: token.borderRadiusSM,
                            }}
                        >
                            {delta >= 0 ? `+${delta}` : delta}%
                        </Tag>
                    )
                }
            />
            <div
                style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: 12,
                }}
            >
                <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
                    <KpiValue
                        tone={tone}
                        parts={
                            value === null ? [{ value: '—' }] : [{ value: `${value}`, unit: '%' }]
                        }
                        size={44}
                        muted={value === null}
                    />
                    {delta !== null && (
                        <Text style={{ fontSize: 13, color: token.colorTextSecondary }}>
                            {valueSuffix}
                        </Text>
                    )}
                </div>
                {value !== null && (
                    <Progress
                        percent={Math.max(0, Math.min(100, value))}
                        showInfo={false}
                        strokeColor={tone.main}
                        railColor={token.colorFillSecondary}
                        size={['100%', 10]}
                        style={{ margin: 0 }}
                    />
                )}
            </div>
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: token.marginXS,
                    flexWrap: 'wrap',
                }}
            >
                {value === null ? (
                    <Text style={{ fontSize: 12, color: token.colorTextSecondary }}>
                        {emptyReason}
                    </Text>
                ) : (
                    <Tag
                        color={statusLevel}
                        icon={statusIcon}
                        style={{ margin: 0, fontWeight: 600, borderRadius: token.borderRadiusSM }}
                    >
                        {statusLabel}
                    </Tag>
                )}
                <Text style={{ fontSize: 12, color: token.colorTextSecondary }}>
                    {targetLabel}: {target}%
                </Text>
            </div>
        </KpiCardShell>
    );
};
