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
        load("/app/mall/mobile/goods-detail.flux.yaml");
    }

    @Test
    public void testLoadCategory() {
        load("/app/mall/mobile/category.flux.yaml");
    }

    @Test
    public void testLoadSearch() {
        load("/app/mall/mobile/search.flux.yaml");
    }

    @Test
    public void testLoadBrandList() {
        load("/app/mall/mobile/brand-list.flux.yaml");
    }

    @Test
    public void testLoadBrandDetail() {
        load("/app/mall/mobile/brand-detail.flux.yaml");
    }

    @Test
    public void testLoadTopicDetail() {
        load("/app/mall/mobile/topic-detail.flux.yaml");
    }

    @Test
    public void testLoadAuthRegister() {
        load("/app/mall/mobile/auth-register.flux.yaml");
    }

    @Test
    public void testLoadAuthForgot() {
        load("/app/mall/mobile/auth-forgot.flux.yaml");
    }

    @Test
    public void testLoadCart() {
        load("/app/mall/mobile/cart.flux.yaml");
    }

    @Test
    public void testLoadCheckout() {
        load("/app/mall/mobile/checkout.flux.yaml");
    }

    @Test
    public void testLoadProfile() {
        load("/app/mall/mobile/profile.flux.yaml");
    }

    private void load(String path) {
        try {
            Map<String, Object> page = pageProvider.getPage(path, "zh-CN");
            System.out.println("LOADED OK " + path + " keys=" + page.keySet());
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException(path, e);
        }
    }
}
