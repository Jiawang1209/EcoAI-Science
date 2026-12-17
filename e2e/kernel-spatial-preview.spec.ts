import { test, expect, 开一段临时会话, 进坞 } from './fixtures.js'
import type { TaskSummary } from '../src/protocol/index.js'

test.use({ dawnOptions: { realKernels: true } })

const python = `
import geopandas as gpd
import numpy as np
from shapely.geometry import Point, LineString
from rasterio.io import MemoryFile
样点 = gpd.GeoDataFrame({"label": ["alpha", "beta", "transect", "empty"]}, geometry=[
    Point(2, 6), Point(5, 3), LineString([(1, 2), (6, 7)]), None
], crs="EPSG:4326")
cells = np.full((66, 42), 11, dtype="int16")
cells[:5, :5] = -9999
cells[-5:, -5:] = 22
mem = MemoryFile()
with mem.open(driver="GTiff", height=66, width=42, count=2, dtype="int16", crs="EPSG:4326", nodata=-9999,
              transform=__import__("rasterio").transform.from_origin(0, 66, 1, 1)) as writer:
    writer.write(cells, 1)
    writer.write(np.full_like(cells, 777), 2)
栅格 = mem.open()
`
const r = `
library(sf)
library(terra)
样点 <- st_sf(label=c("alpha","beta","transect","empty"), geometry=st_sfc(
  st_point(c(2,6)), st_point(c(5,3)), st_linestring(matrix(c(1,2,6,7),ncol=2,byrow=TRUE)),
  st_point(), crs=4326))
cells <- matrix(11,nrow=66,ncol=42)
cells[1:5,1:5] <- NA_real_
cells[62:66,38:42] <- 22
栅格 <- rast(nrows=66,ncols=42,nlyrs=2,xmin=0,xmax=42,ymin=0,ymax=66,crs="EPSG:4326")
values(栅格) <- cbind(as.vector(t(cells)),rep(777,66*42))
`

for (const language of ['python','R'] as const) {
  test(language + ' previews feature bounds and a masked first raster band', async ({ dawn }, info) => {
    const path = language === 'R' ? process.env.DAWN_TEST_R : process.env.DAWN_TEST_PYTHON
    test.skip(!path, '需要真实地理空间测试解释器')
    test.setTimeout(90_000)
    const { page } = dawn
    expect((await page.evaluate(args => window.dawn!.invoke('setInterpreter', args), { language, path: path! })).ok).toBe(true)
    await 开一段临时会话(page)
    const sessionId = await page.evaluate(async () => {
      const reply = await window.dawn!.invoke('listTasks', {})
      return (reply.data as TaskSummary[])[0]!.sessionId!
    })
    const run = async (code: string) => {
      expect((await page.evaluate(args => window.dawn!.invoke('runInKernel', args), { sessionId, language, code })).ok).toBe(true)
    }
    await run(language === 'R' ? r : python)
    const attributes = await page.evaluate(args => window.dawn!.invoke('sampleVariable', args), {
      sessionId, language, name: '样点', rowOffset: 0, columnOffset: 0,
    })
    expect(attributes.ok).toBe(true)
    expect(attributes.data).not.toHaveProperty('spatial')
    await 进坞(page, '概览')
    const variables = page.locator('.panel', { has: page.getByRole('heading', { name: '变量', exact: true }) })

    await variables.getByRole('button', { name: '预览数据：样点', exact: true }).click()
    const vector = variables.getByRole('region', { name: '预览数据：样点', exact: true })
    const map = vector.getByRole('img', { name: '样本要素范围', exact: true })
    await expect(map).toBeVisible({ timeout: 6000 })
    await expect(map.locator('circle')).toHaveCount(2)
    await expect(map.locator('rect')).toHaveCount(1)
    await expect(vector.getByText('EPSG:4326', { exact: true })).toBeVisible()
    await vector.locator('figure').screenshot({ path: info.outputPath(language + '-vector.png') })
    await vector.getByRole('button', { name: '属性数据', exact: true }).click()
    await expect(vector.locator('tbody tr')).toHaveCount(4)
    await expect(vector.getByText('transect', { exact: true })).toBeVisible()
    await vector.getByRole('button', { name: '返回变量列表', exact: true }).click()

    await variables.getByRole('button', { name: '预览数据：栅格', exact: true }).click()
    const raster = variables.getByRole('region', { name: '预览数据：栅格', exact: true })
    const grid = raster.getByRole('img', { name: '首波段抽样', exact: true })
    await expect(grid).toHaveAttribute('viewBox', '0 0 20 32')
    await expect(grid.locator('rect').last()).toBeAttached()
    const values = await grid.locator('rect title').allTextContents()
    expect(values.length).toBeLessThan(640)
    expect(values.length).toBeGreaterThan(600)
    expect(new Set(values)).toEqual(new Set(['11', '22']))
    await raster.locator('figure').screenshot({ path: info.outputPath(language + '-raster.png') })

    await run(language === 'R'
      ? 'cat("GEO_UNCHANGED", nlyr(栅格) == 2 && nrow(样点) == 4 && all(values(栅格[[2]]) == 777), "\\n")'
      : 'print("GEO_UNCHANGED", 栅格.count == 2 and len(样点) == 4 and (栅格.read(2) == 777).all())')
    await expect(page.locator('.turns')).toContainText(/GEO_UNCHANGED (True|TRUE)/)
  })
}
