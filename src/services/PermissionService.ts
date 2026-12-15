import { Permission } from '@/types/Permission';
import { NetworkService } from './NetworkService';
import { ENDPOINTS } from './endpoints';

export class PermissionService {
    static async getAllPermissions(): Promise<Permission[]> {
        const response = await NetworkService.requestJson<Permission[]>({
            method: 'GET',
            url: ENDPOINTS.PERMISSION.BASE,
        });
        return response.result as Permission[];
    }

    static async createPermission(permission: Partial<Permission>): Promise<Permission> {
        const response = await NetworkService.requestJson<Permission>({
            method: 'POST',
            url: ENDPOINTS.PERMISSION.BASE,
            data: permission,
        });
        return response.result as Permission;
    }

    static async getPermissionById(id: number): Promise<Permission> {
        const response = await NetworkService.requestJson<Permission>({
            method: 'GET',
            url: ENDPOINTS.PERMISSION.DETAIL(id),
        });
        return response.result as Permission;
    }

    static async updatePermission(permission: Permission): Promise<Permission> {
        const response = await NetworkService.requestJson<Permission>({
            method: 'PUT',
            url: ENDPOINTS.PERMISSION.BASE,
            data: permission,
        });
        return response.result as Permission;
    }

    static async deletePermission(id: number): Promise<void> {
        const response = await NetworkService.requestJson<void>({
            method: 'DELETE',
            url: ENDPOINTS.PERMISSION.DETAIL(id),
        });
        return response.result;
    }
}
