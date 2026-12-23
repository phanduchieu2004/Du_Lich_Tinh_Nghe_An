import { matchMediaTarget } from './phuong-tien-doi-tuong-bo-so-khop.js';

const targets = [
  {
    targetType: 'destination' as const,
    id: 42,
    code: 'API-VHTTDL-DS-42',
    name: 'Khu di tích Kim Liên',
  },
  {
    targetType: 'destination' as const,
    id: 43,
    code: 'API-VHTTDL-DS-43',
    name: 'Di tích Làng Sen',
  },
];

describe('matchMediaTarget', () => {
  it('matches a destination from a normalized filename with a downloaded hash suffix', () => {
    expect(
      matchMediaTarget('khu-di-tich-kim-lien--376e4be07534.jpg', targets),
    ).toEqual({ status: 'matched', target: targets[0] });
  });

  it('uses the deepest matching folder or filename in a directory path', () => {
    expect(
      matchMediaTarget(
        'Khu di tích Kim Liên/Di tích Làng Sen/001.jpg',
        targets,
      ),
    ).toEqual({ status: 'matched', target: targets[1] });
  });

  it('matches a festival from its normalized name and folder', () => {
    const festival = {
      targetType: 'festival' as const,
      id: 24,
      code: 'API-VHTTDL-LH-24',
      name: 'Lễ hội Đền Cuông',
    };

    expect(
      matchMediaTarget('Le hoi Den Cuong/den-cuong--12345678.jpg', [
        festival,
      ]),
    ).toEqual({ status: 'matched', target: festival });
  });

  it('matches a cultural event from its normalized name and folder', () => {
    const event = {
      targetType: 'cultural-event' as const,
      id: 43,
      code: 'API-VHTTDL-SK-43',
      name: 'Tour đêm "Lửa Xô Viết"',
    };

    expect(
      matchMediaTarget('Tour dem Lua Xo Viet/tour1.webp', [event]),
    ).toEqual({ status: 'matched', target: event });
  });

  it('uses an API code to resolve a filename with duplicate names', () => {
    const first = { ...targets[0], id: 123, code: 'API-VHTTDL-DL-123', name: 'Quảng trường Hồ Chí Minh và Tượng đài Bác Hồ' };
    const second = { ...targets[1], id: 162, code: 'API-VHTTDL-DS-162', name: 'Quảng trường Hồ Chí Minh và Tượng đài Bác Hồ' };

    expect(
      matchMediaTarget(
        'API-VHTTDL-DL-123--Quang-truong-Ho-Chi-Minh-va-Tuong-dai-Bac-Ho.mp4',
        [first, second],
      ),
    ).toEqual({ status: 'matched', target: first });
  });

  it('matches a location name followed by a longer marketing title', () => {
    const destination = {
      targetType: 'destination' as const,
      id: 177,
      code: 'API-VHTTDL-DL-177',
      name: 'Khu du lịch quốc gia Kim Liên, tỉnh Nghệ An',
    };

    expect(
      matchMediaTarget(
        'Khu-du-lich-quoc-gia-Kim-Lien-Nghe-An-Huong-sac-goi-moi.mp4',
        [destination],
      ),
    ).toEqual({ status: 'matched', target: destination });
  });

  it('matches a destination phrase inside a longer audio title', () => {
    const destination = {
      targetType: 'destination' as const,
      id: 200,
      code: 'API-VHTTDL-DS-200',
      name: 'Thành phố Vinh',
    };

    expect(
      matchMediaTarget(
        'Khám phá toàn thành phố Vinh.m4a',
        [destination],
      ),
    ).toEqual({ status: 'matched', target: destination });
  });

  it('returns ambiguous instead of guessing when destination names are identical', () => {
    expect(
      matchMediaTarget('Den Lang Sen/001.jpg', [
        { ...targets[0], name: 'Đền Làng Sen' },
        { ...targets[1], name: 'Đền Làng Sen' },
      ]),
    ).toEqual({
      status: 'ambiguous',
      targets: [
        { ...targets[0], name: 'Đền Làng Sen' },
        { ...targets[1], name: 'Đền Làng Sen' },
      ],
    });
  });

  it('does not assign a file that has no matching destination name or code', () => {
    expect(matchMediaTarget('IMG_0042.jpg', targets)).toEqual({
      status: 'unmatched',
    });
  });

  it('matches tour filenames to corresponding target names', () => {
    const tourTargets = [
      {
        targetType: 'destination' as const,
        id: 100,
        code: 'NA-TOUR-CUA-LO',
        name: 'Cửa Lò',
      },
      {
        targetType: 'destination' as const,
        id: 101,
        code: 'NA-TOUR-LANG-SEN',
        name: 'Khu vực Quê Nội - Làng Sen',
      },
      {
        targetType: 'festival' as const,
        id: 102,
        code: 'NA-TOUR-MIEN-TAY',
        name: 'Ngày hội Văn hóa Các Dân tộc Miền Tây Nghệ An',
      },
    ];

    expect(
      matchMediaTarget(
        'tour-cua-lo-nghe-an--1f108ddfc81e.png',
        tourTargets,
      ),
    ).toEqual({ status: 'matched', target: tourTargets[0] });
    expect(
      matchMediaTarget(
        'tour-lang-sen-que-bac-1-ngay--3304443047c0.png',
        tourTargets,
      ),
    ).toEqual({ status: 'matched', target: tourTargets[1] });
  });
});
