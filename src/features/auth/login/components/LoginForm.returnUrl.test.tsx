import { render, waitFor } from '@testing-library/react';
import LoginForm from './LoginForm';

const mockReplace = jest.fn();
const mockRouter = { replace: mockReplace };
const mockUser = { roles: [], permissions: [] };
let mockReturnUrl: string | null = null;

jest.mock('next/navigation', () => ({
    useRouter: () => mockRouter,
    useSearchParams: () => ({ get: () => mockReturnUrl }),
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/contexts/AuthContext', () => ({
    useAuth: () => ({ login: jest.fn(), isAuthenticated: true, user: mockUser }),
}));
jest.mock('@/configs/permissions/defineAbility', () => ({ defineAbilityFor: jest.fn() }));
jest.mock('@/configs/permissions/routeAccess', () => ({ getDefaultRoute: () => '/home' }));

beforeAll(() => {
    window.matchMedia ??= ((query: string) => ({
        matches: false,
        media: query,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
    })) as unknown as typeof window.matchMedia;
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
});

beforeEach(() => mockReplace.mockReset());

describe('LoginForm: nơi đến sau khi đăng nhập', () => {
    it.each([
        ['/admin/machines?page=2', '/admin/machines?page=2'],
        ['/\\other.test', '/home'],
        ['/.//other.test', '/home'],
        ['//other.test', '/home'],
        [null, '/home'],
    ])('returnUrl %j -> %s', async (returnUrl, expected) => {
        mockReturnUrl = returnUrl;

        render(<LoginForm />);

        await waitFor(() => expect(mockReplace).toHaveBeenCalled());
        expect(mockReplace.mock.calls).toEqual([[expected]]);
    });
});
