import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import SpaceOverviewGrid from '../components/SpaceOverviewGrid';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => key,
    }),
}));

// Mock SpaceNode component since we already have full test coverage for it
jest.mock('../components/SpaceNode', () => {
    return function MockSpaceNode({ space, onToggle, onMachineClick }: any) {
        return (
            <div data-testid={`space-node-${space.spaceId}`}>
                Mock Space Node {space.spaceName}
                <button
                    data-testid={`toggle-${space.spaceId}`}
                    onClick={() => onToggle(space.spaceId)}
                >
                    Toggle {space.spaceName}
                </button>
                {space.machineChildren?.map((machine: any) => (
                    <button
                        key={machine.machineId}
                        data-testid={`machine-${machine.machineId}`}
                        onClick={(e) => onMachineClick(machine, e)}
                    >
                        {machine.machineName}
                    </button>
                ))}
            </div>
        );
    };
});

// Mock Modal Component
jest.mock('@/features/dashboard/machines', () => ({
    MachineTimelineModal: function MockMachineTimelineModal({ open, machine }: any) {
        if (!open) return null;
        return (
            <div data-testid="machine-modal">
                Modal for {machine?.machineName}
                <span data-testid="modal-runtime">{JSON.stringify(machine?.runtimeByStatus)}</span>
                <span data-testid="modal-logs">{JSON.stringify(machine?.logs)}</span>
            </div>
        );
    },
}));

describe('SpaceOverviewGrid Component', () => {
    const defaultGridProps = {
        expandedSpaces: new Set<number>(),
        onToggle: jest.fn(),
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders null when spaceData is null', () => {
        const { container } = render(<SpaceOverviewGrid spaceData={null} {...defaultGridProps} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('renders empty state when spaceData has no children', () => {
        render(<SpaceOverviewGrid spaceData={{ children: [] } as any} {...defaultGridProps} />);

        // Should render the empty InboxOutlined
        expect(
            screen.getByText('machineManagement.emptyStates.noResults.title')
        ).toBeInTheDocument();
    });

    it('renders a SpaceNode for each child in spaceData', () => {
        const mockData = {
            children: [
                { spaceId: 1, spaceName: 'Child 1' },
                { spaceId: 2, spaceName: 'Child 2' },
            ],
        };

        render(<SpaceOverviewGrid spaceData={mockData as any} {...defaultGridProps} />);

        expect(screen.getByTestId('space-node-1')).toBeInTheDocument();
        expect(screen.getByText('Mock Space Node Child 1')).toBeInTheDocument();

        expect(screen.getByTestId('space-node-2')).toBeInTheDocument();
        expect(screen.getByText('Mock Space Node Child 2')).toBeInTheDocument();
    });

    it('passes toggle events to the provided onToggle handler', () => {
        const mockData = {
            children: [{ spaceId: 1, spaceName: 'Child 1' }],
        };
        const onToggle = jest.fn();

        render(
            <SpaceOverviewGrid
                spaceData={mockData as any}
                expandedSpaces={new Set<number>()}
                onToggle={onToggle}
            />
        );

        const toggleBtn = screen.getByTestId('toggle-1');

        fireEvent.click(toggleBtn);

        expect(onToggle).toHaveBeenCalledWith(1);
        expect(screen.getByTestId('space-node-1')).toBeInTheDocument();
    });

    it('cập nhật thời lượng trong modal đang mở khi dữ liệu tổng quan được tải lại', () => {
        const buildData = (runtimeByStatus: Record<string, number>) =>
            ({
                machineChildren: [],
                children: [
                    {
                        spaceId: 1,
                        spaceName: 'Zone 1',
                        children: [],
                        machineChildren: [
                            {
                                machineId: 'm1',
                                machineName: 'PR09',
                                currentStatus: 'ERROR',
                                runtimeByStatus,
                            },
                        ],
                    },
                ],
            }) as any;

        const { rerender } = render(
            <SpaceOverviewGrid
                spaceData={buildData({ RUNTIME: 21600, ERROR: 0 })}
                {...defaultGridProps}
            />
        );

        fireEvent.click(screen.getByTestId('machine-m1'));
        expect(screen.getByTestId('modal-runtime')).toHaveTextContent(
            '{"RUNTIME":21600,"ERROR":0}'
        );

        rerender(
            <SpaceOverviewGrid
                spaceData={buildData({ RUNTIME: 22800, ERROR: 2400 })}
                {...defaultGridProps}
            />
        );

        expect(screen.getByTestId('modal-runtime')).toHaveTextContent(
            '{"RUNTIME":22800,"ERROR":2400}'
        );
        expect(screen.getByTestId('modal-logs')).toHaveTextContent(
            '[{"logStatus":"RUNTIME","totalLogStateTime":22800},{"logStatus":"ERROR","totalLogStateTime":2400}]'
        );
    });
});
