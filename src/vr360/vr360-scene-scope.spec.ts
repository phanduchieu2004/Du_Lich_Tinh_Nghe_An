import { createRequire } from 'node:module';

type TourDetail = {
  defaultScene: string;
  sceneCount: number;
  targetLinks: Array<{
    targetType: string;
    targetId: string;
    name: string;
    defaultScene: string;
  }>;
  scenes: Array<{
    id: string;
    name: string;
    label: string;
    hotspots?: Array<{ targetScene?: string }>;
  }>;
};

const require = createRequire(import.meta.url);
const { filterPublicTourDetailForTarget } = require(
  '../../vr360-api/lib/vr360-service.cjs',
) as {
  filterPublicTourDetailForTarget(
    detail: TourDetail,
    targetType: string,
    targetId: string,
    targetTitle?: string,
  ): TourDetail;
};

describe('VR360 destination scene scope', () => {
  it('shows only scene images associated with the selected destination', () => {
    const detail: TourDetail = {
      defaultScene: 'scene_default',
      sceneCount: 4,
      targetLinks: [
        {
          targetType: 'destination',
          targetId: '46',
          name: 'Nhà cụ Phó Bảng Nguyễn Sinh Sắc',
          defaultScene: 'scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(1)',
        },
        {
          targetType: 'destination',
          targetId: '47',
          name: 'Khu vực Giếng Cốc',
          defaultScene: 'scene_gieng-coc-view_(1)',
        },
      ],
      scenes: [
        {
          id: 'scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(1)',
          name: 'scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(1)',
          label: 'Nhà cụ Phó Bảng Nguyễn Sinh Sắc 1',
          hotspots: [
            { targetScene: 'scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(2)' },
            { targetScene: 'scene_gieng-coc-view_(1)' },
          ],
        },
        {
          id: 'scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(2)',
          name: 'scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(2)',
          label: 'Nhà cụ Phó Bảng Nguyễn Sinh Sắc 2',
        },
        {
          id: 'scene_gieng-coc-view_(1)',
          name: 'scene_gieng-coc-view_(1)',
          label: 'Giếng Cốc 1',
        },
        {
          id: 'scene_ho-sen-view_(1)',
          name: 'scene_ho-sen-view_(1)',
          label: 'Hồ sen 1',
        },
      ],
    };

    const scoped = filterPublicTourDetailForTarget(
      detail,
      'destination',
      '46',
    );

    expect(scoped.scenes.map((scene) => scene.id)).toEqual([
      'scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(1)',
      'scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(2)',
    ]);
    expect(scoped.defaultScene).toBe('scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(1)');
    expect(scoped.sceneCount).toBe(2);
    expect(scoped.scenes[0].hotspots).toEqual([
      { targetScene: 'scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(2)' },
    ]);
  });

  it('keeps all scenes when the tour belongs to a single destination', () => {
    const detail: TourDetail = {
      defaultScene: 'scene_house_(1)',
      sceneCount: 2,
      targetLinks: [
        {
          targetType: 'destination',
          targetId: '46',
          name: 'Nhà cụ Phó Bảng Nguyễn Sinh Sắc',
          defaultScene: 'scene_house_(1)',
        },
      ],
      scenes: [
        { id: 'scene_house_(1)', name: 'scene_house_(1)', label: 'Góc 1' },
        { id: 'scene_house_(2)', name: 'scene_house_(2)', label: 'Góc 2' },
      ],
    };

    expect(
      filterPublicTourDetailForTarget(detail, 'destination', '46').scenes,
    ).toHaveLength(2);
  });

  it('does not fall back to unrelated scenes when the destination is not linked', () => {
    const detail: TourDetail = {
      defaultScene: 'scene_house_(1)',
      sceneCount: 1,
      targetLinks: [
        {
          targetType: 'destination',
          targetId: '46',
          name: 'Nhà cụ Phó Bảng Nguyễn Sinh Sắc',
          defaultScene: 'scene_house_(1)',
        },
      ],
      scenes: [
        { id: 'scene_house_(1)', name: 'scene_house_(1)', label: 'Góc 1' },
      ],
    };

    expect(() =>
      filterPublicTourDetailForTarget(detail, 'destination', '47'),
    ).toThrow('Tour VR360 không được liên kết với điểm du lịch này.');
  });
});
