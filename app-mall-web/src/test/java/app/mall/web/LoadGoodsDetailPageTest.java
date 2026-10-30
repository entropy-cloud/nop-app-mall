package app.mall.web;

import io.nop.api.core.annotations.autotest.NopTestConfig;
import io.nop.api.core.annotations.core.OptionalBoolean;
import io.nop.autotest.junit.JunitBaseTestCase;
import io.nop.web.page.PageProvider;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import java.util.Map;

@NopTestConfig(localDb = true, initDatabaseSchema = OptionalBoolean.TRUE)
public class LoadGoodsDetailPageTest extends JunitBaseTestCase {
    @Inject
    PageProvider pageProvider;

    @Test
    public void testLoadGoodsDetail() {
        try {
            Map<String, Object> page = pageProvider.getPage("/app/mall/mobile/goods-detail.flux.yaml", "zh-CN");
            System.out.println("LOADED OK keys=" + page.keySet());
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException(e);
        }
    }
}
