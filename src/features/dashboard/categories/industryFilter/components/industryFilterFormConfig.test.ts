import { TFunction } from 'i18next';
import { getIndustryFilterFormFields } from './industryFilterFormConfig';

const t = ((key: string) => key) as unknown as TFunction;
const patterns = [{ patternId: 2, patternCode: 'A', patternName: 'Mẫu A', default: true }];

describe('industryFilterFormConfig', () => {
    it('form tạo ca bắt buộc chọn loại SHIFT/OT và mẫu ca', () => {
        const fields = getIndustryFilterFormFields(t, 'create', patterns);
        const category = fields.find((field) => field.name === 'category');
        const pattern = fields.find((field) => field.name === 'shiftPatternId');

        expect(category?.options?.map((option) => option.value)).toEqual(['SHIFT', 'OT']);
        expect(category?.rules).toContainEqual(expect.objectContaining({ required: true }));
        expect(pattern?.options).toEqual([{ value: 2, label: 'Mẫu A' }]);
        expect(pattern?.rules).toContainEqual(expect.objectContaining({ required: true }));
    });

    it('form sửa ca không có loại và mẫu ca vì backend không nhận', () => {
        const names = getIndustryFilterFormFields(t, 'edit', patterns).map((field) => field.name);

        expect(names).not.toContain('category');
        expect(names).not.toContain('shiftPatternId');
    });
});
