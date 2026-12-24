import React from 'react';
import { theme } from 'antd';
import { CheckCircleOutlined } from '@ant-design/icons';

export const TableEmptyState: React.FC<{ text: string }> = ({ text }) => {
    const { token } = theme.useToken();
    return (
        <div style={{ padding: '24px 16px' }}>
            <CheckCircleOutlined
                style={{ fontSize: 28, color: token.colorSuccess, marginBottom: 8 }}
            />
            <div style={{ fontWeight: 500, color: token.colorText, fontSize: 13 }}>{text}</div>
        </div>
    );
};
