import { Role } from '@/types/Role';
import { NetworkService } from './NetworkService';
import { ENDPOINTS } from './endpoints';

export class RoleService {
    static async getAllRoles(): Promise<Role[]> {
        const response = await NetworkService.requestJson<Role[]>({
            method: 'GET',
            url: ENDPOINTS.ROLE.BASE,
        });
        return response.result as Role[];
    }

    static async getRolesForPicking(): Promise<Role[]> {
        const response = await NetworkService.requestJson<Role[]>({
            method: 'GET',
            url: ENDPOINTS.ROLE.PICKING,
        });
        return response.result as Role[];
    }

    static async getRoleById(id: number): Promise<Role> {
        const response = await NetworkService.requestJson<Role>({
            method: 'GET',
            url: ENDPOINTS.ROLE.DETAIL(id),
        });
        return response.result as Role;
    }

    static async createRole(role: Partial<Role>): Promise<Role> {
        const response = await NetworkService.requestJson<Role>({
            method: 'POST',
            url: ENDPOINTS.ROLE.BASE,
            data: role,
        });
        return response.result as Role;
    }

    static async updateRole(role: Pick<Role, 'roleId' | 'description' | 'permissionIds'>): Promise<Role> {
        const response = await NetworkService.requestJson<Role>({
            method: 'PUT',
            url: ENDPOINTS.ROLE.BASE,
            data: role,
        });
        return response.result as Role;
    }

    static async deleteRole(id: number): Promise<void> {
        const response = await NetworkService.requestJson<void>({
            method: 'DELETE',
            url: ENDPOINTS.ROLE.DETAIL(id),
        });
        return response.result;
    }
}
